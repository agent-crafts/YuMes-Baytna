export default {
  fetch(request: Request): Response {
    if (new URL(request.url).pathname === '/api/health') {
      return Response.json({ status: 'ok', version: '0.1.0' });
    }
    return new Response('Not found', { status: 404 });
  },
};
