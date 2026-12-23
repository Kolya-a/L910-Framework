export function enhanceRequest(req) {
  const [path, ...query] = req.url.split('?');
  req.path = path;
  req.query = Object.fromEntries(new URLSearchParams(query.join('?')));
  req.params = {};
  req.body = {};
}
