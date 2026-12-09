(() => {
  function create(layer, canvas, projects) {
    const links = projects.map(({ title, href, target, label }) => {
      const link = document.createElement("a");
      link.className = "studio-board-link";
      link.href = href;
      link.setAttribute("aria-label", label || "Read the " + title + " case study");
      if (target) {
        link.target = target;
        link.rel = "noopener";
      }
      link.hidden = true;
      layer.append(link);
      return link;
    });

    function update(boards) {
      const stage = canvas.getBoundingClientRect();
      const overlay = layer.getBoundingClientRect();
      const dx = stage.left - overlay.left;
      const dy = stage.top - overlay.top;
      const visible = new Set();

      boards.slice().sort((a, b) => b.depth - a.depth).forEach(({ index, points, hitSize = 0 }, order) => {
        let corners = points.map(([x, y]) => [x + dx, y + dy]);
        let left = Math.min(...corners.map(([x]) => x));
        let top = Math.min(...corners.map(([,y]) => y));
        let width = Math.max(...corners.map(([x]) => x)) - left;
        let height = Math.max(...corners.map(([,y]) => y)) - top;
        const visibleWidth = Math.min(left + width, overlay.width) - Math.max(left, 0);
        const visibleHeight = Math.min(top + height, overlay.height) - Math.max(top, 0);
        const link = links[index];
        const visibleMinimum = hitSize ? 12 : 24;
        if (!link || visibleWidth < visibleMinimum || visibleHeight < visibleMinimum) return;
        if (hitSize && (width < hitSize || height < hitSize)) {
          const wider = Math.max(width, hitSize);
          const taller = Math.max(height, hitSize);
          const x = left - (wider - width) / 2;
          const y = top - (taller - height) / 2;
          corners = corners.map(([px, py]) => [x + (px-left)*wider/width, y + (py-top)*taller/height]);
          left = x;
          top = y;
          width = wider;
          height = taller;
        }
        visible.add(index);
        link.hidden = false;
        link.style.left = left + "px";
        link.style.top = top + "px";
        link.style.width = width + "px";
        link.style.height = height + "px";
        link.style.zIndex = String(order + 1);
        link.style.clipPath = "polygon(" + corners.map(([x,y]) => (x-left) + "px " + (y-top) + "px").join(",") + ")";
      });

      links.forEach((link, index) => { if (!visible.has(index)) link.hidden = true; });
      return visible.size > 0;
    }

    return { update };
  }

  window.StudioBoardLinks = { create };
})();
