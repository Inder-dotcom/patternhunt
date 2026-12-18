// Patternhunt for Figma: search the index of verified UX/UI references and drop one on the canvas.
figma.showUI(__html__, { width: 420, height: 600, themeColors: true });

figma.ui.onmessage = async msg => {
  if (msg.type !== 'place') return;
  try {
    const image = figma.createImage(new Uint8Array(msg.bytes));
    const { width, height } = await image.getSizeAsync();
    // (Placed at most 1200px wide, in the middle of what's on screen, and selected.)
    const k = Math.min(1, 1200 / width);
    const rect = figma.createRectangle();
    rect.resize(Math.round(width * k), Math.round(height * k));
    rect.fills = [{ type: 'IMAGE', imageHash: image.hash, scaleMode: 'FILL' }];
    rect.name = `${msg.title || 'Reference'} · ${msg.source || 'Patternhunt'}`;
    const c = figma.viewport.center;
    rect.x = Math.round(c.x - rect.width / 2); rect.y = Math.round(c.y - rect.height / 2);
    figma.currentPage.appendChild(rect);
    figma.currentPage.selection = [rect];
    if (msg.url) rect.setPluginData('source', msg.url);
    figma.notify(`Placed: ${msg.title || 'reference'}${msg.source ? ` (${msg.source})` : ''}`);
    figma.ui.postMessage({ type: 'placed' });
  } catch (e) {
    figma.notify(`Couldn't place that picture: ${String(e && e.message || e).slice(0, 80)}`, { error: true });
    figma.ui.postMessage({ type: 'placed' });
  }
};
