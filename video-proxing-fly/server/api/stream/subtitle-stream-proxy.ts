export default defineEventHandler(async (event) => {
  const query = getQuery(event);
  const subtitleUrl = query.url as string;

  if (!subtitleUrl) {
    throw createError({ statusCode: 400, statusMessage: 'Missing subtitle URL parameter' });
  }

  const upstreamHeaders = upstreamHeadersProxy();
  try {
    const response = await fetch(subtitleUrl, {
      method: 'GET',
      headers: upstreamHeaders,
    });

    if (!response.ok) {
      throw createError({
        statusCode: response.status,
        statusMessage: `Upstream replied with: ${response.status}`,
      });
    }

    // Detect mime type from URL
    const mimeType = subtitleUrl.includes('.vtt')
      ? 'text/vtt; charset=utf-8'
      : subtitleUrl.includes('.ass')
      ? 'text/x-ssa; charset=utf-8'
      : 'application/x-subrip; charset=utf-8';

    const contentLength = response.headers.get('Content-Length');

    const nitroHeaders: Record<string, string> = {
      'Content-Type': mimeType,
      'Content-Disposition': 'inline',
      'Access-Control-Allow-Origin': '*',
      'Cache-Control': 'no-store, no-cache, must-revalidate',
    };

    if (contentLength) {
      nitroHeaders['Content-Length'] = contentLength;
    }

    setResponseHeaders(event, nitroHeaders);

    return new Response(response.body, {
      status: 200,
      headers: new Headers(nitroHeaders),
    });

  } catch (error: any) {
    throw createError({
      statusCode: error.statusCode || 500,
      statusMessage: error.statusMessage || `Subtitle stream error: ${error.message}`,
    });
  }
});