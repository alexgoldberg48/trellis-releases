const byId = id => document.getElementById(id);

function preview() {
  const notes = [
    ["North site", 49, 46, "We chose the north meadow for the trial. It gets morning sun and sits close to the creek."],
    ["Sunlight", 21, 16, "The north meadow gets six hours of direct sun before the ridge casts a shadow."],
    ["Creek", 78, 12, "The creek feeds a shallow pond. Spring floods reach the lower edge of the meadow."],
    ["Soil survey", 14, 63, "The upper slope drains quickly. Plant the first row above the flood line."],
    ["Seed mix", 45, 84, "Start with clover and yarrow. Both tolerate dry soil and attract native bees."],
    ["Bees", 84, 72, "Count visits to each flower patch at noon. Repeat the count after the first rain."],
    ["Pond", 87, 40, "Leave a strip of wildflowers between the pond and the trial plots."]
  ];
  const edges = [[0,1],[0,2],[0,3],[0,4],[0,6],[1,3],[2,6],[3,4],[4,5],[5,6]];
  const graph = byId("graph");
  const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  svg.setAttribute("viewBox", "0 0 500 360");
  svg.setAttribute("preserveAspectRatio", "none");
  svg.setAttribute("aria-hidden", "true");
  graph.append(svg);
  function curve(x, y, endX, endY) {
    const path = document.createElementNS(svg.namespaceURI, "path");
    const midX = (x + endX) / 2 + (y - endY) * .12;
    const midY = (y + endY) / 2 + (endX - x) * .12;
    path.setAttribute("d", `M${x},${y} Q${midX},${midY} ${endX},${endY}`);
    svg.append(path);
    return path;
  }
  const points = notes.map(([,x,y]) => [x * 5, y * 3.6]);
  points.forEach(([x,y], i) => {
    for (let k = 0; k < 5; k++) {
      const angle = k * 1.25 + i;
      const length = 36 + ((i + k) % 3) * 19;
      const dx = x + Math.cos(angle) * length;
      const dy = y + Math.sin(angle) * length;
      if (dx < 4 || dx > 496 || dy < 4 || dy > 356) continue;
      curve(x, y, dx, dy);
      const dot = document.createElementNS(svg.namespaceURI, "circle");
      dot.setAttribute("cx", dx);
      dot.setAttribute("cy", dy);
      dot.setAttribute("r", k % 2 ? 2 : 3.5);
      dot.setAttribute("fill", "#92a6fc");
      svg.append(dot);
    }
  });
  const paths = edges.map(([a,b]) => curve(...points[a], ...points[b]));
  const buttons = notes.map(([name,x,y], index) => {
    const button = document.createElement("button");
    button.textContent = name;
    button.style.left = `${x}%`;
    button.style.top = `calc(${y}% + 11px)`;
    button.addEventListener("click", () => select(index));
    graph.append(button);
    return button;
  });
  function select(index) {
    const linked = new Set();
    edges.forEach((edge, i) => {
      paths[i].classList.toggle("linked", edge.includes(index));
      if (edge.includes(index)) edge.forEach(id => linked.add(id));
    });
    buttons.forEach((button, i) => {
      button.setAttribute("aria-pressed", String(i === index));
      button.classList.toggle("linked", linked.has(i));
    });
    byId("title").textContent = `${notes[index][0]} · ${linked.size - 1} links`;
    byId("excerpt").textContent = notes[index][3];
  }
  select(0);
}

async function release() {
  try {
    const response = await fetch("./release.json", {mode:"same-origin", redirect:"error", cache:"no-store"});
    if (!response.ok) return;
    const {version,build,url,sha256,notes} = await response.json();
    if (typeof version !== "string" || !version.trim() ||
        !(Number.isSafeInteger(build) || (typeof build === "string" && build.trim())) ||
        typeof notes !== "string" || typeof sha256 !== "string" || !/^[a-f0-9]{64}$/i.test(sha256) ||
        typeof url !== "string" || !url.trim()) return;
    const file = new URL(url, location.origin);
    const localHttp = file.protocol === "http:" && file.origin === location.origin;
    if (file.username || file.password || (file.protocol !== "https:" && !localHttp)) return;
    byId("status").textContent = `Trellis ${version} beta · Build ${build}`;
    byId("notes").textContent = notes;
    byId("hash").textContent = sha256;
    byId("package").href = file.href;
    byId("download").href = file.href;
    byId("download").textContent = "Download for Mac ↓";
    byId("release-data").hidden = false;
  } catch (error) {
    console.warn("Release details unavailable:", error.message);
  }
}

release();
preview();
