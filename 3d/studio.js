(() => {
  const lerp = (a, b, t) => a + (b - a) * t;
  const clamp = (value, min = 0, max = 1) => Math.min(max, Math.max(min, value));
  const ease = t => t * t * (3 - 2 * t);
  const mixPoint = (a, b, t) => a.map((value, axis) => lerp(value, b[axis], t));
  const subtract = (a, b) => a.map((value, axis) => value - b[axis]);
  const dot = (a, b) => a.reduce((sum, value, axis) => sum + value * b[axis], 0);
  const normalize = a => a.map(value => value / Math.hypot(...a));
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const center = points => points.reduce((mean, point) => mean.map((value, axis) => value + point[axis] / points.length), [0, 0, 0]);
  const paint = (front, side, top) => [front, front, side, side, top, side];
  const galleryTitles = ["Captivate", "Travel portal", "Deloitte.com modernization", "Chandra", "Knotty Little Loops", "Palette Studio"];
  const galleryCenters = galleryTitles.map((_, index) => 3.79 + index * 4.43);
  const stops = [-3.95, ...galleryCenters, 32.5, 40, 47.3, 50.1, 58];
  const deskLamp = [-1.86, 1.01];
  const sceneLight = (position, scene) => 1 - ease(clamp((Math.abs(position - scene) - .12) / .36));
  const lampColor = intensity => "rgb(" + [116,100,79].map((value,i) =>
    Math.round(lerp(value, [255,223,153][i], intensity))).join(" ") + ")";
  const shadeColor = (off, light) => {
    if (!light) return off;
    const channels = off.slice(1).match(/../g).map(channel => parseInt(channel, 16));
    return "rgb(" + channels.map((channel,i) =>
      Math.round(lerp(channel, [255,221,164][i], light*.60))).join(" ") + ")";
  };

  function cameraPath(points) {
    // The passage is halfway between the desk and the first gallery stop.
    const times = points.map((_, index) => index === 0 ? 0 : index === 1 ? .5 : index - 1);
    const slopes = points.slice(1).map((point, index) => point.map((value, axis) =>
      (value - points[index][axis]) / (times[index + 1] - times[index])
    ));
    const tangents = points.map((point, index) => point.map((_, axis) => {
      const before = slopes[index - 1]?.[axis] ?? 0;
      const after = slopes[index]?.[axis] ?? 0;
      return before * after > 0 ? 2 * before * after / (before + after) : 0;
    }));

    return position => {
      const segment = position < 1 ? Math.floor(position * 2) : Math.floor(position) + 1;
      if (segment >= points.length - 1) return points.at(-1).slice();
      const span = times[segment + 1] - times[segment];
      const t = (position - times[segment]) / span;
      const blend = ease(t);
      return points[segment].map((value, axis) =>
        lerp(value, points[segment + 1][axis], blend)
        + span * t * (1 - t) * ((1 - t) * tangents[segment][axis] - t * tangents[segment + 1][axis])
      );
    };
  }

  function create(canvas, textures, {
    interactiveBoards = false, interactiveBooks = false, roomSigns = {}, showRecognition = true, showAwards = false,
    continuousCamera = false, softCorners = false
  } = {}) {
    const ctx = canvas.getContext("2d", { alpha: false });
    if (!ctx) return null;

    let width, height, eye, forward, right, up, focal, vanishingX, vanishingY;
    let labelAspect = 1;
    const surfaces = [];
    const boards = [];
    const cameraPaths = new Map();

    function project(point) {
      const relative = subtract(point, eye);
      const depth = Math.max(.12, dot(relative, forward));
      return [vanishingX + focal * dot(relative, right) / depth, vanishingY - focal * dot(relative, up) / depth];
    }

    function path(points) {
      ctx.beginPath();
      points.forEach(([x, y], index) => index ? ctx.lineTo(x, y) : ctx.moveTo(x, y));
      ctx.closePath();
    }

    function convexOutline(points) {
      const sorted = points.slice().sort(([x1, y1], [x2, y2]) => x1 - x2 || y1 - y2);
      const chain = ordered => {
        const side = [];
        for (const [x, y] of ordered) {
          while (side.length > 1) {
            const [ax, ay] = side[side.length - 2];
            const [bx, by] = side[side.length - 1];
            if ((bx - ax) * (y - ay) - (by - ay) * (x - ax) > 0) break;
            side.pop();
          }
          side.push([x, y]);
        }
        return side.slice(0, -1);
      };
      return chain(sorted).concat(chain(sorted.reverse()));
    }

    function roundedOutline(points, radius, silhouette = false) {
      if (!softCorners || !radius) return null;
      const depth = dot(subtract(center(points), eye), forward);
      const size = Math.min(8, radius * focal / Math.max(depth, .12));
      if (size < .55) return null;
      const projected = points.map(project);
      const contour = silhouette ? convexOutline(projected) : projected;
      if (contour.length < 3) return null;
      const outline = new Path2D();
      contour.forEach(([x, y], index) => {
        const edge = ([nx, ny]) => {
          const dx = nx - x, dy = ny - y;
          const fraction = Math.min(.3, size / Math.hypot(dx, dy));
          return [x + dx * fraction, y + dy * fraction];
        };
        const before = edge(contour[(index + contour.length - 1) % contour.length]);
        const after = edge(contour[(index + 1) % contour.length]);
        if (index === 0) outline.moveTo(...before);
        else outline.lineTo(...before);
        outline.quadraticCurveTo(x, y, ...after);
      });
      outline.closePath();
      return outline;
    }

    function fill(points, color, radius = 0) {
      ctx.fillStyle = color;
      const outline = roundedOutline(points, radius);
      if (outline) ctx.fill(outline);
      else {
        path(points.map(project));
        ctx.fill();
      }
    }

    function surfaceRect(x, y, w, h, radius) {
      if (!softCorners) {
        ctx.fillRect(x, y, w, h);
        return;
      }
      ctx.beginPath();
      ctx.roundRect(x, y, w, h, radius);
      ctx.fill();
    }

    function line(a, b, color, weight = 1) {
      const start = project(a), end = project(b);
      ctx.beginPath();
      ctx.moveTo(...start);
      ctx.lineTo(...end);
      ctx.strokeStyle = color;
      ctx.lineWidth = weight;
      ctx.stroke();
    }

    const wallRect = (x, y, z, w, h) => [[x,y+h,z],[x+w,y+h,z],[x+w,y,z],[x,y,z]];
    const floorRect = (x, y, z, w, d) => [[x,y,z],[x+w,y,z],[x+w,y,z+d],[x,y,z+d]];

    function add(points, color, draw, outline) {
      surfaces.push({ points, color, draw, outline, depth: dot(subtract(center(points), eye), forward) });
    }

    function addSoft(points, color, radius = .046) {
      add(points, color, () => fill(points, color, radius));
    }

    function addLinkSurface(index, frame, hitSize = 0) {
      boards.push({ index, hitSize, points: frame.map(project), depth: dot(subtract(center(frame), eye), forward) });
    }

    function box(x, y, z, w, h, d, colors) {
      const points = [[x,y,z],[x+w,y,z],[x+w,y+h,z],[x,y+h,z],
        [x,y,z+d],[x+w,y,z+d],[x+w,y+h,z+d],[x,y+h,z+d]];
      const sides = [
        [[0,1,2,3],[0,0,-1]], [[4,5,6,7],[0,0,1]], [[0,4,7,3],[-1,0,0]],
        [[1,5,6,2],[1,0,0]], [[3,2,6,7],[0,1,0]], [[0,1,5,4],[0,-1,0]]
      ];
      // Share one rounded silhouette across the visible faces so adjoining edges stay joined.
      const middle = w + h + d - Math.max(w, h, d) - Math.min(w, h, d);
      const outline = roundedOutline(points, Math.min(.052, middle * .17), true);
      sides.forEach(([corners, normal], index) => {
        const face = corners.map(corner => points[corner]);
        if (dot(subtract(eye, face[0]), normal) > 0) add(face, colors[index], null, outline);
      });
    }

    function loft(lower, upper, sides, top, radius = 0) {
      const outline = radius ? roundedOutline(lower.concat(upper), radius, true) : null;
      lower.forEach((point, index) => {
        const next = (index + 1) % lower.length;
        add([point, lower[next], upper[next], upper[index]], sides[index % sides.length], null, outline);
      });
      if (top) add(upper, top, null, outline);
    }

    function ring(x, y, z, radius, sides = softCorners ? 18 : 12) {
      return Array.from({ length: sides }, (_, index) => {
        const angle = index / sides * Math.PI * 2;
        return [x + Math.cos(angle) * radius, y, z + Math.sin(angle) * radius];
      });
    }

    function panel(points, painter) {
      add(points, null, () => {
        const [a, b, , d] = points.map(project);
        const previousAspect = labelAspect;
        labelAspect = Math.hypot(...subtract(points[3], points[0])) /
          Math.hypot(...subtract(points[1], points[0]));
        ctx.save();
        ctx.transform(b[0]-a[0], b[1]-a[1], d[0]-a[0], d[1]-a[1], a[0], a[1]);
        ctx.beginPath();
        ctx.rect(0, 0, 1, 1);
        ctx.clip();
        painter();
        ctx.restore();
        labelAspect = previousAspect;
      }, roundedOutline(points, .035));
    }

    function label(text, x, y, size, color, maxWidth, weight = 500) {
      const scale = size / 100;
      ctx.save();
      ctx.translate(x, y);
      // Letterforms use square world units even when the panel itself is wide.
      ctx.scale(scale * labelAspect, scale);
      ctx.fillStyle = color;
      ctx.font = weight + ' 100px "DM Sans", sans-serif';
      ctx.fillText(text, 0, 0, maxWidth / (scale * labelAspect));
      ctx.restore();
    }

    function glow(x, y, z, radius, color) {
      const [px, py] = project([x, y, z]);
      const edge = project([x + radius, y, z]);
      const size = Math.max(2, Math.hypot(edge[0] - px, edge[1] - py));
      const gradient = ctx.createRadialGradient(px, py, 0, px, py, size);
      gradient.addColorStop(0, color);
      gradient.addColorStop(1, "#fcb76500");
      ctx.fillStyle = gradient;
      ctx.fillRect(px - size, py - size, size * 2, size * 2);
    }

    function contactShadow(x, z, radius, strength) {
      const [px, py] = project([x, 0, z]);
      const across = project([x + radius, 0, z]);
      const away = project([x, 0, z - radius]);
      const rx = Math.max(1, Math.hypot(across[0] - px, across[1] - py));
      const ry = Math.max(1, Math.hypot(away[0] - px, away[1] - py));
      ctx.save();
      ctx.translate(px, py);
      ctx.scale(rx, ry);
      const shadow = ctx.createRadialGradient(0, 0, 0, 0, 0, 1);
      shadow.addColorStop(0, "rgb(76 45 33 / " + strength + ")");
      shadow.addColorStop(1, "#4c2d2100");
      ctx.fillStyle = shadow;
      ctx.fillRect(-1, -1, 2, 2);
      ctx.restore();
    }

    function paintRoom() {
      const horizon = project([0, 0, 0])[1];
      const wall = ctx.createLinearGradient(0, 0, 0, height);
      wall.addColorStop(0, "#fcf8ef");
      wall.addColorStop(.68, "#f4ebdd");
      wall.addColorStop(1, "#e9ddc9");
      ctx.fillStyle = wall;
      ctx.fillRect(0, 0, width, height);
      const left = Math.floor(eye[0] - 15);
      const rightEdge = left + 30;
      fill(floorRect(left, 0, 0, 30, eye[2] - .13), "#ece3d1");
      const plank = .58;
      for (let x = Math.floor(left / plank) * plank; x < rightEdge; x += plank) {
        line([x, .001, 0], [x, .001, eye[2] - .14], "#a08b762b");
      }
      for (let z = .72; z < eye[2] - .2; z += .86) {
        line([left, .002, z], [rightEdge, .002, z], "#a08b762b");
      }
      fill(wallRect(left, .025, .035, 30, .105), "#dad0be");
      line([left,.13,.036], [rightEdge,.13,.036], "#fff8eb", 1.5);

      // Window light and table shadows are painted into the scene.
      if (Math.abs(eye[0] + 3.95) < 12) {
        fill([[-6.2,.006,.06],[-4,.006,.06],[-2.7,.006,3.2],[-5,.006,3.6]], "#f9c88b45");
        fill([[-5.95,.008,.42],[-.98,.008,.42],[-.51,.008,2.57],[-5.18,.008,2.57]], "#633e382b");
        fill([[-4.7,.009,1.9],[-2.8,.009,1.9],[-2.25,.009,3.4],[-4.29,.009,3.28]], "#633e3825");
        [[-5.67,1.7],[-1.35,1.73],[-4.83,2.79],[-4.05,2.79]].forEach(([x, z]) => contactShadow(x, z, .34, .27));
      }

      const wash = ctx.createLinearGradient(0, Math.min(horizon, height * .65), 0, height);
      wash.addColorStop(0, "#81442900");
      wash.addColorStop(1, "#8144290c");
      ctx.fillStyle = wash;
      ctx.fillRect(0, 0, width, height);
    }

    function paintWindow(drift) {
      box(-6.32, 1.52, .02, 2.58, 2.16, .07, paint("#a77354", "#85533b", "#d4a176"));
      panel(wallRect(-6.22, 1.63, .105, 2.38, 1.94), () => {
        const sky = ctx.createLinearGradient(0, 0, 1, 1);
        sky.addColorStop(0, "#f2bb77");
        sky.addColorStop(.53, "#ffdc9b");
        sky.addColorStop(1, "#fff2c9");
        ctx.fillStyle = sky;
        ctx.fillRect(0, 0, 1, 1);
        ctx.fillStyle = "#ffefd1";
        ctx.beginPath();
        ctx.arc(.79 - .34 * drift, .235 + .105 * drift, .12, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "#c9836261";
        [[0,.72,.17,.28],[.19,.8,.19,.2],[.42,.66,.13,.34],[.61,.82,.13,.18],[.78,.69,.22,.31]].forEach(rect => ctx.fillRect(...rect));
        ctx.fillStyle = "#fff0d6";
        ctx.fillRect(.478, 0, .035, 1);
        ctx.fillRect(0, .49, 1, .042);
      });
      box(-6.41, 1.49, .015, 2.78, .075, .22, paint("#9b6d4e", "#80543a", "#e1b286"));
    }

    function paintBoard() {
      box(-2.92, 2.12, .03, 1.63, 1.03, .065, paint("#92573d", "#734432", "#c78c60"));
      panel(wallRect(-2.84, 2.19, .105, 1.47, .89), () => {
        ctx.fillStyle = "#b8865e";
        ctx.fillRect(0, 0, 1, 1);
        for (let i = 0; i < 4; i++) {
          const x = .064 + (i % 2) * .309;
          const y = .13 + Math.floor(i / 2) * .40;
          ctx.fillStyle = "#6e463446";
          surfaceRect(x + .018, y + .025, .273, .325, .016);
          ctx.fillStyle = i % 2 ? "#efd4a5" : "#f6dfac";
          surfaceRect(x, y, .273, .325, .016);
          path([[x+.232,y+.325],[x+.273,y+.271],[x+.273,y+.325]]);
          ctx.fillStyle = "#d5b483";
          ctx.fill();
          ctx.fillStyle = "#9a5a45";
          ctx.fillRect(x + .113, y + .036, .035, .022);
          ctx.fillStyle = "#b5977199";
          ctx.fillRect(x + .04, y + .146, .162, .014);
          ctx.fillRect(x + .04, y + .199, .109, .014);
        }
        ctx.fillStyle = "#6e463446";
        surfaceRect(.696, .23, .255, .575, .018);
        ctx.fillStyle = "#f4e7d1";
        surfaceRect(.679, .21, .255, .575, .018);
        label("VISIT FLOW", .707, .32, .044, "#1b7444", .198, 600);
        ctx.fillStyle = "#9eae95";
        ctx.fillRect(.755, .405, .064, .272);
        ctx.fillStyle = "#57775f";
        [[.716,.385],[.749,.513],[.716,.641]].forEach(([x,y]) => ctx.fillRect(x,y,.142,.075));
      });
    }

    function paintDesk(light) {
      const wood = paint("#80533f", "#644031", "#a5714e");
      box(-5.94, 1.022, .37, 4.82, .071, 1.62, paint("#9e6b4b", "#794c38", "#bd865b"));
      const desktop = floorRect(-5.9, 1.13, .41, 4.74, 1.54);
      loft(floorRect(-5.94, 1.093, .37, 4.82, 1.62), desktop, ["#bb805a","#a36e4c","#c8976e","#c18a62"], null, .052);
      panel(desktop, () => {
        ctx.fillStyle = "#c4956e";
        ctx.fillRect(0, 0, 1, 1);
        ctx.fillStyle = "#a16c492b";
        [.15,.23,.42,.64,.72,.89].forEach((y,i) => ctx.fillRect(.035 + i % 2 * .08,y,.84 - i % 3 * .075,.005));
        if (light > 0) {
          const pool = ctx.createRadialGradient(.85, .39, 0, .85, .39, .23);
          pool.addColorStop(0, "rgb(255 222 157 / " + light*.72 + ")");
          pool.addColorStop(1, "#ffdc9800");
          ctx.fillStyle = pool;
          ctx.fillRect(.60, .12, .40, .61);
        }
      });
      [[-5.72,.58],[-5.72,1.68],[-1.48,.58],[-1.48,1.68]].forEach(([x,z]) => {
        box(x, 0, z, .105, 1.03, .105, wood);
      });
      const drawerStart = surfaces.length;
      box(-2.12, .735, .63, .84, .255, 1.02, wood);
      box(-1.85, .845, 1.65, .25, .018, .026, paint("#c6a17a", "#8d694f", "#d0aa7d"));
      // Treat the recessed drawer as behind the desktop when their projected faces overlap.
      surfaces.slice(drawerStart).forEach(face => { face.depth += 1.25; });

      const dark = paint("#3f3935", "#2d2a29", "#605955");
      box(-4.13, 1.131, .83, .74, .034, .43, dark);
      box(-3.822, 1.163, .94, .115, .365, .09, dark);
      paintMonitor(dark);
      box(-4.32, 1.135, 1.36, 1.15, .035, .29, paint("#c1ab97", "#a18d7c", "#ebdac4"));
      panel(floorRect(-4.32, 1.172, 1.36, 1.15, .29), () => {
        ctx.fillStyle = "#ede0cd";
        ctx.fillRect(0, 0, 1, 1);
        ctx.fillStyle = "#9e8a73";
        for (let row = 0; row < 3; row++) {
          for (let column = 0; column < 13; column++) {
            surfaceRect(.05 + column * .071, .16 + row * .24, .048, .117, .009);
          }
        }
      });
      box(-3.02, 1.135, 1.45, .19, .052, .24, paint("#b3a392", "#8f7a69", "#dfd2c4"));
      box(-2.71, 1.131, 1.47, .49, .043, .34, paint("#e9d9b9", "#bfab8c", "#f0e3c8"));
      box(-2.725, 1.174, 1.455, .52, .016, .373, paint("#526554", "#3f5747", "#647a64"));
      box(-2.727, 1.132, 1.455, .025, .057, .373, paint("#405345", "#35463b", "#576d59"));
      const mugBase = ring(-5.10, 1.132, 1.51, .108);
      const mugRim = ring(-5.10, 1.348, 1.51, .126);
      loft(mugBase, mugRim, ["#e0cfb7","#cab59a","#ebd9be","#d8c2a7"], "#f6e9cd");
      add(ring(-5.10, 1.350, 1.51, .096), "#70503b");
      box(-5.27, 1.208, 1.47, .058, .077, .064, paint("#ddcbb2", "#aa8f74", "#e8d9bf"));
    }

    function paintMonitor(frame) {
      const x = -4.78, y = 1.49, z = .82, w = 2.03, h = 1.155, depth = .094, bezel = .042;
      box(x, y, z, w, h, depth, frame);
      const screen = wallRect(x + bezel, y + bezel, z + depth + .005, w - bezel * 2, h - bezel * 2);
      const point = ([u,v]) => mixPoint(mixPoint(screen[0], screen[1], u), mixPoint(screen[3], screen[2], u), v);
      add(screen, null, () => {
        // Project each part of the wireframe onto the screen plane so it shares all four corners.
        const shape = (points, color) => fill(points.map(point), color);
        const rect = (a,b,width,height,color,radius = .012) => fill(
          [[a,b],[a+width,b],[a+width,b+height],[a,b+height]].map(point), color, radius
        );
        fill(screen, "#f5f4ee");
        rect(0, 0, 1, .13, "#dddcd4");
        [.057,.092,.127].forEach(a => rect(a,.035,.02,.036,"#afb4a7"));
        rect(.055,.19,.18,.73,"#e5e6df");
        [.25,.37,.49,.61].forEach((b,i) => rect(.083,b,i === 0 ? .097 : .074,.026,"#b7c1b7"));
        rect(.28,.21,.36,.035,"#b7c1b7");
        rect(.28,.30,.66,.27,"#d4dbd2");
        shape([[.32,.505],[.49,.362],[.61,.456],[.75,.341],[.9,.505]],"#b6c5b7");
        [.28,.51,.74].forEach(a => {
          rect(a,.635,.205,.265,"#e0e4dc");
          rect(a+.026,.716,.119,.027,"#afbdb1");
          rect(a+.026,.779,.087,.023,"#afbdb1");
        });
      }, roundedOutline(screen, .032));
    }

    function paintPlantsAndLamp(progress, light) {
      const planterBase = ring(-5.45, 1.131, .88, .147);
      const planterRim = ring(-5.45, 1.405, .88, .209);
      loft(planterBase, planterRim, ["#9a634a","#a16a4e","#bf8866","#b37959"], "#cb9670");
      add(ring(-5.45, 1.408, .88, .167), "#765843");
      const leaves = [
        [-5.67, 1.87, .84], [-5.43, 2.01, .83], [-5.19, 1.85, .94],
        [-5.79, 1.68, .98], [-5.1, 1.64, .91]
      ];
      const sway = Math.sin(progress * Math.PI) * .07;
      leaves.forEach(([x, y, depth], i) => {
        const tip = [x + sway * (y - 1.4), y, depth];
        const base = [-5.45, 1.45, .88];
        const bend = mixPoint(base, tip, .58);
        addSoft([base, [bend[0] - .095, bend[1] + .08, bend[2]], tip,
          [bend[0] + .11, bend[1] + .044, bend[2] + .036]],
          ["#617256", "#556e54", "#728066", "#708159", "#4d644a"][i], .018);
      });
      const brass = paint("#806d54", "#62513e", "#b0a081");
      const [lampX,lampZ] = deskLamp;
      loft(ring(lampX, 1.132, lampZ, .252),ring(lampX, 1.17, lampZ, .219),
        ["#7d674c","#8e7756","#9c835f"], "#ac9570");
      box(lampX-.023, 1.166, lampZ-.023, .046, .914, .046, brass);
      const shade = ring(lampX, 1.885, lampZ, .292);
      loft(shade, ring(lampX, 2.209, lampZ, .139),
        ["#b87846","#cb8b51","#d39b64","#ca8b52","#b37744","#ab7044"].map(color => shadeColor(color, light)),
        shadeColor("#dda56b",light));
      add(shade, "#a17049");
      add(ring(lampX, 1.883, lampZ, .244), lampColor(light));

      const chair = paint("#664e3e", "#49392f", "#8b6b53");
      box(-4.91, .50, 2.12, .94, .081, .73, chair);
      loft(floorRect(-4.88,.574,2.15,.88,.665),floorRect(-4.84,.651,2.18,.80,.60),
        ["#495b4b","#405043","#576652","#4b5b4d"], "#677662", .048);
      const back = [[-4.89,.66,2.82],[-4.89,1.17,2.86],[-4.83,1.29,2.9],[-4.64,1.32,2.93],
        [-4.24,1.32,2.93],[-4.04,1.29,2.9],[-3.97,1.17,2.86],[-3.97,.66,2.82]];
      loft(back, back.map(([x,y,z]) => [x,y,z+.084]), ["#526252","#415043","#697764"], "#596b58", .038);
      addSoft(back, "#73816e", .038);
      [[-4.87,2.19],[-4.08,2.19],[-4.87,2.75],[-4.08,2.75]].forEach(([x, depth]) => {
        box(x, 0, depth, .075, .54, .075, chair);
      });
    }

    function paintGallery(index, focus) {
      const mid = galleryCenters[index];
      const z = lerp(.025, .21, focus);
      const x = mid - 1.97, y = .92 + focus * .05, w = 3.94, h = 2.45;
      const yaw = .10 * (1 - focus);
      const turn = point => {
        const dx = point[0] - mid;
        return [mid + dx * Math.cos(yaw), point[1], point[2] + dx * Math.sin(yaw)];
      };
      const rectangle = (inset, depth) => wallRect(x + inset, y + inset, z + depth, w - 2 * inset, h - 2 * inset).map(turn);
      const frame = rectangle(0, .09);
      if (interactiveBoards) addLinkSurface(index, frame);
      const shadow = lerp(.06, .155, focus);
      addSoft(wallRect(x + shadow, y - shadow, .045, 3.99, 2.46), "#81523a30");
      addSoft(wallRect(x + shadow*.63, y - shadow*.63, .046, 3.96, 2.45), "#81523a36");
      addSoft(frame, "#775640", .065);
      addSoft(rectangle(.044, .092), "#b18b68");
      addSoft(rectangle(.062, .094), "#f2e9d9", .036);
      const image = textures.gallery[index];
      const screenW = w - .36, screenH = 1.97;
      const screen = wallRect(x + .18, y + .26, z + .10, screenW, screenH).map(turn);
      panel(screen, () => {
        ctx.fillStyle = "#e3ded2";
        ctx.fillRect(0, 0, 1, 1);
        if (image?.naturalWidth) {
          const ratio = image.naturalWidth / image.naturalHeight / (screenW / screenH);
          const iw = Math.min(1, ratio), ih = Math.min(1, 1 / ratio);
          ctx.drawImage(image, (1-iw)/2, (1-ih)/2, iw, ih);
        }
      });
      panel(wallRect(x + .18, y + .103, z + .135, screenW, .11).map(turn), () => {
        label(galleryTitles[index].toUpperCase(), 0, .78, .52, "#78533d", .96, 600);
      });
    }

    function paintDeskPrint() {
      box(.15, 1.53, .018, .83, 1.18, .055, paint("#875239", "#6e4731", "#b5845b"));
      panel(wallRect(.21, 1.59, .078, .71, 1.06), () => {
        ctx.fillStyle = "#efd9b7";
        ctx.fillRect(0, 0, 1, 1);
        ctx.fillStyle = "#b77356";
        ctx.fillRect(.17, .22, .65, .55);
        ctx.fillStyle = "#e9bb87";
        ctx.beginPath();
        ctx.arc(.50, .49, .24, 0, 2 * Math.PI);
        ctx.fill();
      });
    }

    function paintDivider(x) {
      box(x, .075, 0, .12, 4.9, .105, paint("#d2a582", "#b78a68", "#dfbc99"));
      box(x - .035, .11, .097, .19, .08, .025, paint("#e3bd95", "#af7c5c", "#f0cda4"));
    }

    function wallTitle(x, y, width, title, size = .59) {
      panel(wallRect(x, y, .12, width, .24), () => label(title, .02, .72, size, "#78533d", .96, 600));
    }

    function chair(x, z, direction, fabric) {
      const seat = paint(fabric, "#485449", "#768570");
      const oak = paint("#795945", "#5b4435", "#997454");
      box(x - .37, .45, z - .34, .74, .13, .68, seat);
      const backZ = z + direction * .29;
      const contour = [[x-.36,.55,backZ],[x-.36,1.04,backZ],[x-.27,1.15,backZ],
        [x+.27,1.15,backZ],[x+.36,1.04,backZ],[x+.36,.55,backZ]];
      loft(contour, contour.map(([a,b,c]) => [a,b,c+.07]), [fabric,"#4d5b4c","#61725f"], fabric, .038);
      addSoft(contour, fabric, .038);
      [-.26,.26].forEach(dx => [-.24,.24].forEach(dz => box(x + dx, 0, z + dz, .073, .48, .073, oak)));
    }

    function paintMeeting(activity, light) {
      wallTitle(33.19, 3.39, 1.85, roomSigns.leadership || "THE ROUND TABLE");
      const spots = [[31.33,1.01,-1],[33.57,1.01,-1],[31.32,2.44,1],[33.62,2.38,1]];
      const studioWood = paint("#88634d", "#624533", "#ab7e59");
      fill(floorRect(30.34, .004, .58, 4.3, 2.83), "#a6755535", .11);
      spots.forEach(([x,z,dir], index) => {
        contactShadow(x,z,.51,.23);
        chair(x,z,dir,index === activity ? "#8b9a78" : "#60715c");
      });
      const firstPedestalFace = surfaces.length;
      box(32.32, 0, 1.47, .29, 1.02, .28, studioWood);
      surfaces.slice(firstPedestalFace).forEach(face => { face.depth += .55; });
      loft(ring(32.46, 1.035, 1.65, 1.29, 20), ring(32.46, 1.15, 1.65, 1.24, 20),
        ["#ab7655","#ac7654","#996646","#ac7654"], "#c7986d");
      [[31.93,2.03],[32.69,2.02],[32.72,1.26],[31.99,1.26]].forEach(([x,z], index) => {
        box(x,1.149,z,.32,.011,.22,paint("#d0be9d","#a68c67",index === activity ? "#f7e1a8" : "#e5d4b5"));
      });
      box(32.44, 3.18, 1.46, .025, 1.62, .025, paint("#746352","#554639","#a48d71"));
      loft(ring(32.46, 2.92, 1.48, .47), ring(32.46, 3.32, 1.48, .18),
        ["#ba8051","#cc9057","#c58751","#ae7147"].map(color => shadeColor(color, light)),
        shadeColor("#dc9c60",light));
      add(ring(32.46, 2.918, 1.48, .43), lampColor(light));
    }

    function paintReading(detail, light, bookMotion) {
      const x = 40;
      wallTitle(38.47,3.29,3.15,roomSigns.reading || "THE READING NOOK");
      const cabinet = paint("#835c43","#664633","#ac7a51");
      box(x-.48,.39,.065,2.65,2.56,.075,cabinet);
      box(x-.49,.37,.14,.085,2.61,.66,cabinet);
      box(x+2.11,.37,.14,.085,2.61,.66,cabinet);
      [.38,1.22,2.07,2.92].forEach(y => box(x-.48,y,.14,2.66,.075,.68,cabinet));
      const covers = ["#6d7c69", "#a66950", "#c49264"];
      const subjects = ["AI & FIGMA", "TEAMS", "UX RESEARCH"];
      covers.forEach((cover,index) => {
        const lift = ease(clamp(1 - Math.abs(detail - (.12 + .36 * index)) / .26)) * bookMotion;
        const bookX = x - .18 + .73 * index + (index - 1) * .09 * lift;
        const z = .44 + .65 * lift, y = 1.30 + .18 * lift;
        box(bookX,y,z,.49,.61,.132,paint(cover,"#795e48","#eee0c2"));
        if (interactiveBooks) addLinkSurface(galleryTitles.length + index, wallRect(bookX, y, z+.137, .49, .61), 32);
        panel(wallRect(bookX+.025,y+.035,z+.137,.44,.53), () => {
          ctx.fillStyle = cover;
          ctx.fillRect(0,0,1,1);
          ctx.fillStyle = "#edd6b2";
          ctx.fillRect(.11,.22,.17,.022);
          label(subjects[index],.11,.42,.145,"#fff1d6",.79,600);
        });
      });
      const olive = paint("#647461","#4c5e50","#819078");
      contactShadow(38.55,2.1,.9,.30);
      box(37.87,.39,1.41,1.43,.31,1.28,olive);
      box(37.93,.62,1.36,1.31,.79,.26,olive);
      box(37.86,.66,1.59,.23,.36,.9,olive);
      box(39.09,.66,1.59,.22,.36,.9,olive);
      box(38.03,.64,1.65,1.08,.15,.85,olive);
      [[38,1.52],[39.11,1.52],[38,2.48],[39.11,2.48]].forEach(([a,b]) => box(a,0,b,.087,.40,.087,cabinet));
      loft(ring(37.55,.005,1.18,.32),ring(37.55,.064,1.18,.29),["#76644e","#997f5b"],"#b29a74");
      box(37.53,.05,1.16,.043,2.18,.043,paint("#78674f","#5e4e3b","#b19c75"));
      loft(ring(37.55,2.11,1.18,.43),ring(37.55,2.59,1.18,.24),
        ["#c29159","#bc874e","#d4a477"].map(color => shadeColor(color, light)),shadeColor("#e0b482",light));
      add(ring(37.55,2.108,1.18,.38), lampColor(light));
    }

    function framedPrint(x, y, w, h, artist) {
      box(x,y,.02,w,h,.065,paint("#8c6249","#6a4837","#b18a67"));
      panel(wallRect(x+.055,y+.055,.093,w-.11,h-.11), artist);
    }

    function paintAbout() {
      wallTitle(45.54,roomSigns.aboutSubtitle ? 3.23 : 3.34,3.1,roomSigns.about || "THE ABOUT WALL");
      if (roomSigns.aboutSubtitle) wallTitle(45.54,3.06,3.1,roomSigns.aboutSubtitle,.38);
      framedPrint(44.87,1.39,1.21,1.61,() => {
        ctx.fillStyle = "#f1ead9";
        ctx.fillRect(0,0,1,1);
        const avatar = textures.avatar;
        if (avatar?.naturalWidth) {
          const width = .88;
          const height = width * 1.10 / 1.50 * (avatar.naturalHeight / avatar.naturalWidth);
          const x = (1 - width) / 2, y = (1 - height) / 2;
          if (softCorners) {
            ctx.save();
            ctx.beginPath();
            ctx.roundRect(x, y, width, height, .025);
            ctx.clip();
          }
          ctx.drawImage(avatar, x, y, width, height);
          if (softCorners) ctx.restore();
        }
      });
      framedPrint(46.31,1.39,2.94,1.61,() => {
        ctx.fillStyle = "#f4ebd8";
        ctx.fillRect(0,0,1,1);
        if (showAwards) label("A career in design",.105,.20,.103,"#1b7444",.79,600);
        else label("A CAREER IN DESIGN",.09,.16,.073,"#1b7444",.84,600);
        ctx.fillStyle = "#a5a78c";
        ctx.fillRect(.112,.25,.012,.62);
        [["2023","Deloitte USI"],["2018","TCS"],["2017","OYO Rooms"],["2012","Triad Software"]].forEach(([year,name],i)=>{
          const y=.31+i*.164;
          ctx.fillStyle = "#68856a";
          ctx.fillRect(.091,y-.033,.052,.049);
          label(year,.174,y+.023,.075,"#57483b",.18,600);
          label(name,.39,y+.023,.073,"#57483b",.52,500);
        });
      });
      const credentialBoard = (x, content) => {
        framedPrint(x,showRecognition ? 1.71 : 1.39,1.72,showRecognition ? 1.29 : 1.61,() => {
          ctx.fillStyle = "#efe5d1";
          ctx.fillRect(0,0,1,1);
          content();
        });
      };
      credentialBoard(49.52,() => {
        label(showAwards ? "Education" : "EDUCATION",.105,.20,.103,"#1b7444",.79,600);
        label("M.Des · Product Design",.105,.49,.085,"#634e3e",.79,600);
        label("B.E. · Production Engineering",.105,.70,.078,"#634e3e",.79,500);
      });
      if (showAwards) {
        credentialBoard(51.51,() => {
          label("Awards",.105,.20,.103,"#1b7444",.79,600);
          ctx.fillStyle = "#dce7d1";
          surfaceRect(.07,.255,.86,.31,.022);
          const awardText = (text,y,color="#634e3e") => label(text,.105,y,.073,color,.79,500);
          awardText("Outstanding",.348,"#174f34");
          awardText("Performance Award",.434,"#174f34");
          awardText("OPA (2026)",.520,"#174f34");
          awardText("Applause Award",.646);
          awardText("2025",.732);
          awardText("2 Spot Awards",.844);
          awardText("2024, 2025",.930);
        });
      }
      if (showRecognition) {
        framedPrint(49.52,.87,1.72,.65,() => {
          ctx.fillStyle = "#d0a77e";
          ctx.fillRect(0,0,1,1);
          label("RECOGNITION",.13,.59,.16,"#593f2d",.76,600);
        });
      }
    }

    function paintPassage(lightAmount) {
      const x=58, ground=.05, spring=2.43, depth=.1;
      wallTitle(57.4,3.71,1.5,"CONTACT");
      const arch = (radius, z, base = ground) => {
        const points = [[x-radius,base,z],[x+radius,base,z]];
        for (let i=0; i<=24; i++) {
          const angle = i / 24 * Math.PI;
          points.push([x + Math.cos(angle)*radius,spring + Math.sin(angle)*radius,z]);
        }
        return points;
      };
      addSoft(arch(1.13,depth),"#b29575",.065);
      addSoft(arch(1.025,depth+.012),"#ecdcc2",.052);
      const opening = arch(.935,depth+.026);
      add(opening,null,() => {
        ctx.save();
        path(opening.map(project));
        ctx.clip();
        const [topX,topY] = project([x,spring+.94,depth]);
        const [,bottomY] = project([x,ground,depth]);
        const glow = ctx.createLinearGradient(topX,topY,topX,bottomY);
        glow.addColorStop(0,"#d5b892");
        glow.addColorStop(.65,"#f6deab");
        glow.addColorStop(1,"#e0be8b");
        fill(opening,glow);
        const distant = (a,b,c) => [x+a,b,depth+c];
        fill([distant(-.93,.05,0),distant(-.61,.05,-1.35),distant(-.61,2.44,-1.35),distant(-.93,3.02,0)],"#d2b891");
        fill([distant(.93,.05,0),distant(.58,.05,-1.35),distant(.58,2.44,-1.35),distant(.93,3.02,0)],"#e6cba0");
        fill([distant(-.93,.05,0),distant(.93,.05,0),distant(.58,.05,-1.35),distant(-.61,.05,-1.35)],"#d9c198");
        fill(wallRect(x-.415,.05,depth-1.34,.83,2.47),"#fbefd0");
        ctx.restore();
      }, roundedOutline(opening, .042));
      if (lightAmount > 0) {
        fill([[x-.8,.01,.18],[x+.85,.01,.18],[x+1.28,.01,2.7],[x-.22,.01,2.50]],
          "rgb(254 222 164 / " + lightAmount*.26 + ")");
      }
    }
    function draw(position = 0, centerX = .5, detail = 0, centerY = .5) {
      boards.length = 0;
      const bounds = canvas.getBoundingClientRect();
      width = bounds.width;
      height = bounds.height;
      if (width < 1 || height < 1) return boards;
      const dpi = Math.min(window.devicePixelRatio || 1, 1.5);
      const pixelsWide = Math.round(width * dpi), pixelsHigh = Math.round(height * dpi);
      if (canvas.width !== pixelsWide) canvas.width = pixelsWide;
      if (canvas.height !== pixelsHigh) canvas.height = pixelsHigh;
      ctx.setTransform(dpi, 0, 0, dpi, 0, 0);

      const p = clamp(position, 0, stops.length - 1);
      const index = Math.floor(p), next = Math.min(index + 1, stops.length - 1);
      const t = p - index;
      vanishingX = width * centerX;
      vanishingY = height * centerY;
      const sceneWidth = width * 2 * Math.min(centerX, 1 - centerX);
      const landscape = sceneWidth / height > 1.44;
      const galleryDistance = landscape ? 4.17 : 4.75;
      const focusX = i => i === 10 && showAwards ? 51.36 : stops[i];
      const lookAt = i => [focusX(i), i === 0 ? 1.72 : [7,8].includes(i) ? 1.60 : 2.07, i === 0 ? .42 : .3];
      const cameraAt = i => {
        if (i === 0) return [-2.75, 2.3, landscape ? 5.85 : 6.95];
        if (i === 7) return [stops[i] + 1.18, 2.45, landscape ? 5.65 : 6.15];
        if (i === 8) return [stops[i] - 1.05, 2.39, landscape ? 5.5 : 6];
        return [focusX(i), 2.11, i === 11 ? galleryDistance + .3 : galleryDistance];
      };
      const passageEye = [.2, 2.27, 7.15], passageLook = [.33, 1.91, .25];
      let look;
      if (continuousCamera) {
        if (!cameraPaths.has(landscape)) {
          const eyePoints = stops.map((_, i) => cameraAt(i));
          const lookPoints = stops.map((_, i) => lookAt(i));
          eyePoints.splice(1, 0, passageEye);
          lookPoints.splice(1, 0, passageLook);
          cameraPaths.set(landscape, { eyeAt: cameraPath(eyePoints), lookAt: cameraPath(lookPoints) });
        }
        const path = cameraPaths.get(landscape);
        eye = path.eyeAt(p);
        look = path.lookAt(p);
        if (index > 0) eye[2] += Math.sin(t * Math.PI) ** 2 * (next <= 6 ? .36 : .65);
      } else if (index === 0) {
        eye = t < .5 ? mixPoint(cameraAt(0), passageEye, ease(t*2)) : mixPoint(passageEye, cameraAt(1), ease((t-.5)*2));
        look = t < .5 ? mixPoint(lookAt(0), passageLook, ease(t*2)) : mixPoint(passageLook, lookAt(1), ease((t-.5)*2));
      } else {
        eye = mixPoint(cameraAt(index), cameraAt(next), ease(t));
        look = mixPoint(lookAt(index), lookAt(next), ease(t));
        eye[2] += Math.sin(t*Math.PI) * (next <= 6 ? .36 : .65);
      }
      forward = normalize(subtract(look, eye));
      right = normalize(cross(forward, [0, 1, 0]));
      up = cross(right, forward);
      focal = Math.min(height * 1.18, sceneWidth * (landscape ? .92 : .97)) * (sceneWidth / height < .88 ? .94 : 1);

      paintRoom();
      surfaces.length = 0;
      const near = (x,distance=10) => Math.abs(eye[0]-x) < distance;
      const deskLight = sceneLight(p, 0);
      const tableLight = sceneLight(p, 7);
      const readingLight = sceneLight(p, 8);
      if (near(-3.95, 11)) {
        glow(-5.05, 2.43, .04, 3.62, "#fff0bc7d");
        paintWindow(ease(clamp(Math.max(p / .8, detail * .52))));
        paintBoard();
        paintDesk(deskLight);
        paintPlantsAndLamp(Math.min(p, 1), deskLight);
        paintDeskPrint();
      }
      galleryCenters.forEach((x,i) => {
        if (!near(x, 10.5)) return;
        const focus = ease(clamp(1 - Math.abs(p - i - 1) * 1.52));
        if (focus > 0) glow(x, 2.57, .04, 2.9, "#ffe4b681");
        paintGallery(i, focus);
      });
      [28.87,36.47,43.67,54.15].forEach(x => { if (near(x)) paintDivider(x); });
      if (near(32.5)) {
        if (tableLight > 0) glow(32.46,2.15,1.34,2.05,"rgb(255 226 161 / " + tableLight*.38 + ")");
        paintMeeting(Math.min(3,Math.floor(clamp(detail)*4)), tableLight);
      }
      if (near(40)) {
        if (readingLight > 0) glow(37.55,2.25,1.18,1.8,"rgb(255 211 139 / " + readingLight*.42 + ")");
        const bookMotion = 1 - ease(clamp((Math.abs(p - 8) - .32) / .48));
        paintReading(clamp(detail), readingLight, bookMotion);
      }
      if (near(48.7)) paintAbout();
      if (near(58)) {
        const light = ease(clamp((p - 10.24) / .76));
        glow(58,1.72,.14,2.65,"rgb(255 219 148 / " + light*.30 + ")");
        paintPassage(light);
      }
      surfaces.sort((a, b) => b.depth - a.depth);
      for (const surface of surfaces) {
        if (surface.outline) {
          ctx.save();
          ctx.clip(surface.outline);
        }
        if (surface.draw) surface.draw();
        else fill(surface.points, surface.color);
        if (surface.outline) ctx.restore();
      }
      if (deskLight > 0) glow(deskLamp[0], 1.86, deskLamp[1], .40, "rgb(255 207 123 / " + deskLight*.54 + ")");
      if (tableLight > 0) glow(32.46,2.89,1.48,.54,"rgb(255 222 149 / " + tableLight*.51 + ")");
      if (readingLight > 0) glow(37.55,2.08,1.18,.48,"rgb(255 208 130 / " + readingLight*.53 + ")");

      const vignette = ctx.createRadialGradient(width*.5, height*.44, Math.min(width, height)*.27, width*.5, height*.44, Math.hypot(width,height)*.63);
      vignette.addColorStop(0, "#72423100");
      vignette.addColorStop(1, "#72574421");
      ctx.fillStyle = vignette;
      ctx.fillRect(0, 0, width, height);
      return boards;
    }
    return { draw };
  }

  window.PortfolioStudio = { create };
})();
