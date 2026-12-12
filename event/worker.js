export default {
  fetch(request, env) {
    if (request.method !== 'GET' && request.method !== 'HEAD') {
      return new Response('Method not allowed.', {
        status: 405,
        headers: { Allow: 'GET, HEAD' },
      });
    }

    return env.ASSETS.fetch(request);
  },
};
