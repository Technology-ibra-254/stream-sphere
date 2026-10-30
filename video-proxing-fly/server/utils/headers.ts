export const proxyHeaders = () => {
  const PH_IP = "49.144.0.1";
  const fetchHeaders: Record<string, string> = {
    'User-Agent': 'okhttp/4.12.0',
    'Referer': 'https://netfilm.world/',
    'Origin': 'https://netfilm.world',
    'Accept': '*/*',
    'Accept-Language': 'en-US,en;q=0.9',
    'X-Client-Info': '{"timezone":"Asia/Manila"}',
    'X-Forwarded-For': PH_IP,
    'CF-Connecting-IP': PH_IP,
    'X-Real-IP': PH_IP,
    'CF-IPCountry': 'PH',
    'Connection': 'keep-alive'
  };

  return fetchHeaders;
}

export const upstreamHeadersProxy = () => {
  const upstreamHeaders: Record<string, string> = {
    'User-Agent': 'okhttp/4.12.0',
    'Referer': 'https://fmoviesunblocked.net/',
    'Origin': 'https://fmoviesunblocked.net',
    'Accept': '*/*',
  };
 return upstreamHeaders;
}

