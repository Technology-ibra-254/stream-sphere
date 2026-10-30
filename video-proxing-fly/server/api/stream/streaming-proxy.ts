import { defineEventHandler, getQuery, getHeader, createError, setResponseHeaders, setResponseStatus, sendStream } from 'h3';
import { Readable } from 'node:stream';

export default defineEventHandler(async (event) => {
  // 1. Extract full target URL (preserves unencoded signature parameters)
  const rawUrl = event.node.req.url || '';
  const match = rawUrl.match(/[?&]url=([^&]+.*)$/);
  
  let videoUrl = getQuery(event).url as string;
  if (match) {
    videoUrl = decodeURIComponent(match[1]);
  }

  if (!videoUrl) {
    throw createError({ statusCode: 400, message: 'URL required' });
  }

  // 2. Validate allowed domain (only hakunaymatata.com)
  const allowedHostPattern = /^https:\/\/([a-z0-9-]+\.)?hakunaymatata\.com\//i;
  if (!allowedHostPattern.test(videoUrl)) {
    console.log('❌ Invalid host requested:', videoUrl);
    throw createError({ statusCode: 403, message: 'Invalid video source' });
  }

  console.log('✅ Proxying URL:', videoUrl);

  // 3. Get range header for video seeking
  const rangeHeader = getHeader(event, 'range');

  // 4. Setup abort controller for client disconnection
  const controller = new AbortController();
  event.node.req.on('close', () => {
    controller.abort();
  });

  // 5. Anti-block headers
  const fetchHeaders = proxyHeaders();  
  if (rangeHeader) {
    fetchHeaders['Range'] = rangeHeader;
  }

  try {
    // 6. Fetch with retry logic (handles 429/426 rate limiting)
    let response;
    let retries = 3;
    let delay = 1000;

    for (let i = 0; i < retries; i++) {
      try {
        response = await fetch(videoUrl, {
          method: 'GET',
          headers: fetchHeaders,
          signal: controller.signal
        });

        // If rate limited, wait and retry
        if (response.status === 429 || response.status === 426) {
          console.log(`⏳ Rate limited (${response.status}), retry ${i + 1}/${retries} in ${delay}ms...`);
          await new Promise(resolve => setTimeout(resolve, delay));
          delay *= 2; // Exponential backoff
          continue;
        }

        // Success - break out of retry loop
        break;

      } catch (fetchError: any) {
        // If it's an abort error, re-throw to handle below
        if (fetchError.name === 'AbortError') {
          throw fetchError;
        }
        
        // Otherwise retry on network errors
        if (i < retries - 1) {
          console.log(`⏳ Network error, retry ${i + 1}/${retries} in ${delay}ms...`);
          await new Promise(resolve => setTimeout(resolve, delay));
          delay *= 2;
          continue;
        }
        
        throw fetchError;
      }
    }

    // If no response after retries
    if (!response) {
      throw createError({ statusCode: 500, message: 'No response after retries' });
    }

    // 7. Check response status
    if (!response.ok && response.status !== 206) {
      const errorText = await response.text();
      console.log('❌ Upstream error body:', errorText);
      throw createError({ 
        statusCode: response.status, 
        message: `Upstream error: ${response.status} ${response.statusText}`
      });
    }

    // 8. Build response headers
    const headers: Record<string, string> = {
      'Content-Type': response.headers.get('content-type') || 'video/mp4',
      'Accept-Ranges': 'bytes',
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Expose-Headers': 'Content-Range, Accept-Ranges, Content-Length',
      'Cache-Control': 'no-cache',
    };

    const contentRange = response.headers.get('content-range');
    const contentLength = response.headers.get('content-length');
    if (contentRange) headers['Content-Range'] = contentRange;
    if (contentLength) headers['Content-Length'] = contentLength;

    setResponseHeaders(event, headers);
    setResponseStatus(event, response.status);

    // 9. Convert web stream to Node.js readable stream
    const nodeStream = Readable.fromWeb(response.body as any);
    nodeStream.on('error', (err) => {
      console.error('❌ Stream error:', err);
    });

    console.log('✅ Streaming started successfully');
    return sendStream(event, nodeStream);

  } catch (e: any) {
    // 10. Handle errors
    if (e.name === 'AbortError') {
      console.log('⏹️ Client disconnected, stream aborted');
      return;
    }
    
    console.error('❌ Streaming error:', e.message);
    throw createError({ 
      statusCode: e.statusCode || 500, 
      message: e.message || 'Internal server error'
    });
  }
});