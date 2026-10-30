// server/api/download.get.ts
export default defineEventHandler(async (event) => {
  const query = getQuery(event);
  const videoUrl = query.url as string;

  if (!videoUrl) throw createError({ statusCode: 400, statusMessage: 'Missing video URL' });

  const filename = ((query.filename as string) || 'video.mp4').replace(/[^a-zA-Z0-9._\-]/g, ' ');

  const rangeHeader = getHeader(event, 'range');

  const upstreamHeaders = proxyHeaders();
  if (rangeHeader) upstreamHeaders['Range'] = rangeHeader;

  try {
    // ✅ RETRY LOGIC (same as streaming)
    let response;
    let retries = 3;
    let delay = 1000;

    for (let i = 0; i < retries; i++) {
      response = await fetch(videoUrl, {
        method: 'GET',
        headers: upstreamHeaders,
      });

      if (response.status === 429 || response.status === 426) {
        console.log(`⏳ Rate limited (${response.status}), retry ${i + 1}/${retries} in ${delay}ms...`);
        await new Promise(resolve => setTimeout(resolve, delay));
        delay *= 2;
        continue;
      }

      break;
    }

    if (!response) {
      throw createError({ statusCode: 500, statusMessage: 'No response after retries' });
    }

    if (!response.ok && response.status !== 206) {
      throw createError({ 
        statusCode: response.status, 
        statusMessage: `Mirror returned error: ${response.statusText}` 
      });
    }

    if (!response.body) throw createError({ statusCode: 502, statusMessage: 'Mirror returned empty body' });

    const contentLength = response.headers.get('content-length');
    const contentRange = response.headers.get('content-range');
    const contentType = response.headers.get('content-type') || 'video/mp4';

    const headers = new Headers({
      'Content-Type': contentType,
      'Content-Disposition': `attachment; filename="${filename}"`,
      'Accept-Ranges': 'bytes',
      'Access-Control-Allow-Origin': '*',
      'Cache-Control': 'public, max-age=86400',
      'X-Content-Type-Options': 'nosniff',
      ...(contentLength && { 'Content-Length': contentLength }),
      ...(contentRange && { 'Content-Range': contentRange }),
    });

    return new Response(response.body, {
      status: response.status,
      headers: headers
    });

  } catch (error: any) {
    console.error('[Download Proxy Error]', error.message);
    throw createError({ statusCode: 500, statusMessage: `Streaming failed: ${error.message}` });
  }
});