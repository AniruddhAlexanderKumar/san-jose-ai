const sharp = require('./backend/node_modules/sharp');
const svg = '<svg xmlns="http://www.w3.org/2000/svg" width="120" height="120" viewBox="0 0 120 120">' +
  '<defs><linearGradient id="bg" x1="0%" y1="0%" x2="100%" y2="100%">' +
  '<stop offset="0%" style="stop-color:#1a73e8"/>' +
  '<stop offset="100%" style="stop-color:#2563eb"/>' +
  '</linearGradient></defs>' +
  '<rect width="120" height="120" rx="20" fill="url(#bg)"/>' +
  '<text x="60" y="56" text-anchor="middle" fill="white" font-family="Inter,Arial,sans-serif" font-weight="800" font-size="42" letter-spacing="-1">SJ</text>' +
  '<text x="60" y="86" text-anchor="middle" fill="rgba(255,255,255,0.85)" font-family="Inter,Arial,sans-serif" font-weight="700" font-size="22" letter-spacing="1">AI</text>' +
  '</svg>';
sharp(Buffer.from(svg)).resize(120, 120).png().toFile('images/sjlogo.png')
  .then(function() { console.log('Created sjlogo.png'); })
  .catch(function(e) { console.error(e); });