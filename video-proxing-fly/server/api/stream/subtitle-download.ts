// server/api/subtitle.get.ts

export default defineEventHandler(async (event) => {
  const query = getQuery(event);
  const subTitleUrl = query.url as string;

  // 1. Initial validation block
  if (!subTitleUrl) {
    throw createError({ statusCode: 400, statusMessage: 'Missing subtitle URL parameter' });
  }

  // 2. Extract and sanitize the filename parameter
  let rawFilename = (query.filename as string) || 'sub.srt';
  
  // Clean out dangerous characters for filesystem safety
  rawFilename = rawFilename.replace(/[^a-zA-Z0-9._\-]/g, ' ');

  // FORCE RULE: Strip out extensions like .vtt or .ass and ensure it strictly ends with .srt
  let filename = rawFilename;
  if (!filename.toLowerCase().endsWith('.srt')) {
    // If it has a dot extension, replace it, otherwise just attach .srt
    const lastDotIndex = filename.lastIndexOf('.');
    if (lastDotIndex !== -1) {
      filename = filename.substring(0, lastDotIndex) + '.srt';
    } else {
      filename = filename + '.srt';
    }
  }

  const upstreamHeaders = upstreamHeadersProxy();

  try {
    // 4. Fetch the subtitle file from the secured CDN connection
    const response = await fetch(subTitleUrl, {
      method: 'GET',
      headers: upstreamHeaders,
    });

    if (!response.ok) {
      throw createError({
        statusCode: response.status,
        statusMessage: `Upstream Subtitle Host replied with code: ${response.status}`,
      });
    }

    // 5. Gather response metadata properties
    const contentLength = response.headers.get('Content-Length');

    // Configure structural parameters for text file streaming
    const responseHeaders = new Headers({
      'Content-Type': 'text/srt; charset=utf-8',
      'Content-Disposition': `attachment; filename="${filename}"`,
      'Access-Control-Allow-Origin': '*',
      'Cache-Control': 'no-store, no-cache, must-revalidate',
      'X-Content-Type-Options': 'nosniff',
    });

    // Explicitly configure Nitro/H3 Response headers layout context
    const nitroHeaders: Record<string, string> = {
      'Content-Type': 'text/srt; charset=utf-8',
      'Content-Disposition': `attachment; filename="${filename}"`,
      'Access-Control-Allow-Origin': '*',
      'Cache-Control': 'no-store, no-cache, must-revalidate',
      'X-Content-Type-Options': 'nosniff',
    };

    if (contentLength) {
      responseHeaders.set('Content-Length', contentLength);
      nitroHeaders['Content-Length'] = contentLength;
    }

    // Force context registry configuration update
    setResponseHeaders(event, nitroHeaders);

    // 6. Pipe raw subtitle text stream directly back to the downloader setup
    return new Response(response.body, {
      status: 200,
      headers: responseHeaders,
    });

  } catch (error: any) {
    console.error('[Subtitle Proxy Error Tracking]:');
    throw createError({
      statusCode: error.statusCode || 500,
      statusMessage: error.statusMessage || `Subtitle retrieval stream failure: ${error.message}`,
    });
  }
});