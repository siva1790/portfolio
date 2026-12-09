(() => {
  const groups = ".studio-actions, .studio-list, .studio-timeline";

  function unitsFor(source) {
    const units = [];
    const children = [...source.children];
    let index = 0;
    if (children[0]?.matches(".studio-eyebrow") && children[1]?.matches("h1,h2")) {
      const heading = document.createElement("div");
      heading.append(children[0].cloneNode(true), children[1].cloneNode(true));
      units.push({ node: heading });
      index = 2;
    }
    for (; index < children.length; index++) {
      const node = children[index];
      if (node.matches(groups)) {
        [...node.children].forEach(item => units.push({ node: item, group: node }));
      } else {
        units.push({ node });
      }
    }
    return units;
  }

  function add(page, unit) {
    const element = unit.node.cloneNode(true);
    if (!unit.group) {
      page.append(element);
      return () => element.remove();
    }
    const last = page.lastElementChild;
    const reuse = last?.studioGroup === unit.group;
    const group = reuse ? last : unit.group.cloneNode(false);
    if (!reuse) {
      group.studioGroup = unit.group;
      if (group.matches("ol")) group.start = [...unit.group.children].indexOf(unit.node) + 1 || 1;
      page.append(group);
    }
    group.append(element);
    return reuse ? () => element.remove() : () => group.remove();
  }

  function fits(page) {
    // A marker measures the content even when the page clips its overflow.
    const end = document.createElement("span");
    end.style.display = "block";
    page.append(end);
    const used = end.getBoundingClientRect().top + parseFloat(getComputedStyle(page).paddingBottom);
    const bottom = page.getBoundingClientRect().bottom;
    end.remove();
    return page.clientHeight > 0 && used <= bottom + 1;
  }

  function tryAdd(page, unit) {
    const remove = add(page, unit);
    if (fits(page)) return true;
    remove();
    return false;
  }

  function split(page, unit) {
    if (unit.node.matches("a,button")) return null;
    const walker = document.createTreeWalker(unit.node, NodeFilter.SHOW_TEXT);
    const boundaries = [];
    let textNode = walker.nextNode();
    while (textNode) {
      for (const match of textNode.data.matchAll(/\S+\s*/g)) {
        boundaries.push([textNode, match.index + match[0].length]);
      }
      textNode = walker.nextNode();
    }
    if (boundaries.length < 2) return null;

    function fragment(boundary, isTail) {
      const range = document.createRange();
      range.selectNodeContents(unit.node);
      if (isTail) range.setStart(...boundary);
      else range.setEnd(...boundary);
      const node = unit.node.cloneNode(false);
      node.append(range.cloneContents());
      if (isTail) {
        node.removeAttribute("id");
        node.querySelectorAll("[id]").forEach(element => element.removeAttribute("id"));
      }
      return { ...unit, node };
    }

    let low = 0;
    let high = boundaries.length - 2;
    let best = -1;
    while (low <= high) {
      const mid = (low + high) >> 1;
      const undo = add(page, fragment(boundaries[mid], false));
      const fitsNow = fits(page);
      undo();
      if (fitsNow) {
        best = mid;
        low = mid + 1;
      } else {
        high = mid - 1;
      }
    }
    return best < 0 ? null : [fragment(boundaries[best], false), fragment(boundaries[best], true)];
  }

  function build(source, container) {
    const originalTitle = source.querySelector("h1,h2");
    const units = unitsFor(source);
    const pages = [];

    function startPage() {
      const page = source.cloneNode(false);
      page.removeAttribute("id");
      page.removeAttribute("data-source");
      page.removeAttribute("data-panel");
      page.classList.add("studio-page");
      page.inert = true;
      page.setAttribute("aria-hidden", "true");
      if (pages.length && originalTitle) {
        const title = document.createElement("h2");
        title.textContent = originalTitle.textContent;
        title.className = "studio-continuation";
        title.id = originalTitle.id + "-part-" + (pages.length + 1);
        page.setAttribute("aria-labelledby", title.id);
        page.append(title);
      }
      container.append(page);
      pages.push(page);
      return page;
    }

    let page = startPage();
    let populated = false;
    for (let index = 0; index < units.length; index++) {
      const unit = units[index];
      if (tryAdd(page, unit)) {
        populated = true;
        continue;
      }
      if (populated) {
        page = startPage();
        if (tryAdd(page, unit)) continue;
      }
      page.querySelector(".studio-continuation")?.remove();
      if (originalTitle && !page.querySelector("h1,h2") && page !== pages[0]) {
        page.removeAttribute("aria-labelledby");
        page.setAttribute("aria-label", originalTitle.textContent);
      }
      if (tryAdd(page, unit)) {
        populated = true;
        continue;
      }
      page.classList.add("studio-page-dense");
      if (tryAdd(page, unit)) {
        populated = true;
        continue;
      }
      const fragments = split(page, unit);
      if (fragments) {
        add(page, fragments[0]);
        units.splice(index + 1, 0, fragments[1]);
      } else {
        add(page, unit);
      }
      populated = true;
    }
    return pages;
  }

  window.StudioPages = { build };
})();
