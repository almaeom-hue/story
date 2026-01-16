// 1. 소설 데이터 (TTL)
const ttlData = `@prefix rdfs: <http://www.w3.org/2000/01/rdf-schema#> .
@prefix ex: <http://example.org/story/> .
@prefix schema: <https://schema.org/> .

ex:Chansung a schema:Person ; rdfs:label "노찬성" ; ex:desc "할머니와 단둘이 사는 소년, 책임감이 강함" .
ex:Evan a schema:Animal ; rdfs:label "에반" ; ex:desc "찬성이가 돌보는 늙은 개, 암 투병 중" .
ex:Grandmother a schema:Person ; rdfs:label "할머니" ; ex:desc "찬성의 유일한 가족, 고속도로 휴게소에서 일함" .
ex:Smartphone a schema:Symbol ; rdfs:label "스마트폰" ; ex:desc "찬성의 욕망이자 또래 집단에 속하고 싶은 마음" .
ex:EuthanasiaFund a schema:Event ; rdfs:label "안락사 비용" ; ex:desc "책임의 무게, 아르바이트의 목적" .
ex:PartTimeJob a schema:Event ; rdfs:label "아르바이트" ; ex:desc "전단지 붙이기, 사회적 현실을 마주하는 공간" .

ex:Chansung ex:돌봄 ex:Evan .
ex:Chansung ex:함께삼 ex:Grandmother .
ex:Chansung ex:갈망 ex:Smartphone .
ex:Chansung ex:모으다 ex:EuthanasiaFund .
ex:Chansung ex:수행 ex:PartTimeJob .
ex:PartTimeJob ex:마련 ex:EuthanasiaFund .
ex:Smartphone ex:방해 ex:EuthanasiaFund .
ex:Evan ex:필요 ex:EuthanasiaFund .`;

// 2. 데이터 파싱 및 그래프 초기화
document.addEventListener('DOMContentLoaded', () => {
    initGraph();

    // Enter 키로 메시지 전송
    document.getElementById('user-input').addEventListener('keypress', (e) => {
        if (e.key === 'Enter') sendMessage();
    });
});

function initGraph() {
    const nodes = [];
    const links = [];
    const nodeMap = new Map();

    // 간단한 파서 (Regex 기반 - 한글 지원 강화)
    const lines = ttlData.split('\n');
    lines.forEach(line => {
        if (!line.trim() || line.startsWith('@')) return;

        // Node Definition (Label & Type)
        if (line.includes('rdfs:label')) {
            const idMatch = line.match(/ex:(\w+)/);
            const labelMatch = line.match(/rdfs:label "([^"]+)"/);
            const typeMatch = line.match(/schema:(\w+)/);
            const descMatch = line.match(/ex:desc "([^"]+)"/);

            if (idMatch && labelMatch) {
                const id = idMatch[1];
                if (!nodeMap.has(id)) {
                    const node = {
                        id: id,
                        label: labelMatch[1],
                        type: typeMatch ? typeMatch[1] : 'Unknown',
                        desc: descMatch ? descMatch[1] : ''
                    };
                    nodes.push(node);
                    nodeMap.set(id, node);
                }
            }
        }

        // Links
        // ex:Subject ex:Predicate ex:Object . 형태 파싱 (한글 포함)
        const linkMatch = line.match(/ex:(\w+)\s+ex:([^\s]+)\s+ex:(\w+)/);
        if (linkMatch) {
            links.push({
                source: linkMatch[1],
                predicate: linkMatch[2],
                target: linkMatch[3]
            });
        }
    });

    renderGraph(nodes, links);
}

function renderGraph(nodes, links) {
    const container = document.getElementById('graph-container');
    const width = container.clientWidth;
    const height = container.clientHeight;

    // Remove existing SVG
    d3.select("#graph-container").selectAll("*").remove();

    const svg = d3.select("#graph-container")
        .append("svg")
        .attr("width", width)
        .attr("height", height)
        .attr("viewBox", [0, 0, width, height])
        .style("max-width", "100%")
        .style("height", "100%"); // Ensure SVG takes full height

    // Simulation Setup - 화면 꽉 차게 조정
    const simulation = d3.forceSimulation(nodes)
        .force("link", d3.forceLink(links).id(d => d.id).distance(220)) // 거리 대폭 늘림
        .force("charge", d3.forceManyBody().strength(-2000)) // 반발력 대폭 증가
        .force("center", d3.forceCenter(width / 2, height / 2))
        .force("collide", d3.forceCollide().radius(70)); // 충돌 반경 증가

    // Arrow Marker
    svg.append("defs").selectAll("marker")
        .data(["end"])
        .enter().append("marker")
        .attr("id", "arrow")
        .attr("viewBox", "0 -5 10 10")
        .attr("refX", 28) // 화살표 위치 미세 조정
        .attr("refY", 0)
        .attr("markerWidth", 8) // 화살표 크기 확대
        .attr("markerHeight", 8)
        .attr("orient", "auto")
        .append("path")
        .attr("d", "M0,-5L10,0L0,5")
        .attr("fill", "#bcaaa4"); // Soft brown for arrow

    // Draw Links
    const link = svg.append("g")
        .selectAll("g")
        .data(links)
        .join("g");

    link.append("line")
        .attr("class", "link")
        .attr("marker-end", "url(#arrow)");

    link.append("text")
        .text(d => d.predicate)
        .attr("fill", "#6d4c41") // 진한 갈색
        .attr("font-size", "14px")
        .attr("font-weight", "bold")
        .attr("text-anchor", "middle")
        .attr("dy", -8)
        .style("text-shadow", "0 1px 3px rgba(255,255,255,0.9)");

    // Draw Nodes
    const node = svg.append("g")
        .selectAll("g")
        .data(nodes)
        .join("g")
        .attr("class", "node")
        .call(drag(simulation));

    // Node Colors based on Type (Bright Theme)
    const colorScale = {
        'Person': '#81c784', // Green
        'Animal': '#ffb74d', // Orange
        'Symbol': '#e57373', // Red
        'Event': '#64b5f6', // Blue
        'Unknown': '#e0e0e0'
    };

    node.append("circle")
        .attr("r", 25) // 증대
        .attr("fill", d => colorScale[d.type] || colorScale['Unknown'])
        .attr("stroke", "#fff")
        .attr("stroke-width", 3);

    node.append("text")
        .text(d => d.label)
        .attr("dy", 45) // 위치 조정
        .attr("text-anchor", "middle")
        .style("font-size", "15px") // 폰트 확대
        .style("font-weight", "bold")
        .style("opacity", 1);

    // Tooltip / Interaction
    node.on("click", (event, d) => {
        // Show info in chat or alert
        const desc = d.desc || "설명이 없습니다.";
        addMsg('bot', `<b>[${d.label}]</b><br>${desc}`, true);
    });

    // Update positions
    simulation.on("tick", () => {
        link.select("line")
            .attr("x1", d => d.source.x)
            .attr("y1", d => d.source.y)
            .attr("x2", d => d.target.x)
            .attr("y2", d => d.target.y);

        link.select("text")
            .attr("x", d => (d.source.x + d.target.x) / 2)
            .attr("y", d => (d.source.y + d.target.y) / 2);

        node.attr("transform", d => `translate(${d.x},${d.y})`);
    });
}

function drag(simulation) {
    function dragstarted(event) {
        if (!event.active) simulation.alphaTarget(0.3).restart();
        event.subject.fx = event.subject.x;
        event.subject.fy = event.subject.y;
    }

    function dragged(event) {
        event.subject.fx = event.x;
        event.subject.fy = event.y;
    }

    function dragended(event) {
        if (!event.active) simulation.alphaTarget(0);
        event.subject.fx = null;
        event.subject.fy = null;
    }

    return d3.drag()
        .on("start", dragstarted)
        .on("drag", dragged)
        .on("end", dragended);
}

// 3. 챗봇 답변 로직
function getAnswer(q) {
    // 키워드 정규화
    q = q.replace(/\s+/g, '');

    if (q.includes('아르바이트') && q.includes('이유')) {
        return "찬성이는 <b>에반의 안락사 비용 11만 4천원</b>을 모으기 위해 아르바이트를 시작했어. 하지만 그건 동시에 에반을 위한 '책임'을 다하기 위한 것이기도 해.";
    }
    if (q.includes('스마트폰')) {
        return "스마트폰은 찬성이의 <b>순수한 욕망</b>이자, 또래 집단에 속하고 싶은 마음을 상징해. 안락사 비용을 써버린 후, 스마트폰은 찬성이에게 <b>죄책감의 증거</b>가 되어버렸어.";
    }
    if (q.includes('에반') && (q.includes('누구') || q.includes('무엇'))) {
        return "에반은 찬성이와 함께 자란 늙은 개야. 찬성이에게는 단순한 애완동물이 아닌, 마음을 나누는 <b>가족</b>이자 지켜줘야 할 존재지.";
    }
    if (q.includes('안락사') || q.includes('죽음')) {
        return "찬성이는 에반의 고통을 덜어주기 위해 안락사를 결심하지만, 그 과정에서 현실적인 문제(돈)와 개인적인 욕망(스마트폰) 사이에서 갈등해.";
    }
    if (q.includes('찬성') && q.includes('성격')) {
        return "찬성이는 책임감이 강하고 마음이 여린 소년이야. 할머니가 힘들까 봐 혼자서 문제를 해결하려고 노력하는 모습이 인상적이지.";
    }

    return "그 부분에 대해서는 아직 잘 모르겠어. '아르바이트 이유', '스마트폰의 의미', '에반' 등에 대해 물어봐 줄래?";
}

// 4. 메시지 전송 로직
function sendMessage() {
    const input = document.getElementById('user-input');
    const msg = input.value;
    if (!msg) return;

    addMsg('user', msg);
    input.value = '';

    // Typing indicator simulation
    setTimeout(() => {
        addMsg('bot', getAnswer(msg));
    }, 600);
}

function addMsg(sender, text, isHtml = false) {
    const chat = document.getElementById('chat-messages');
    const div = document.createElement('div');
    div.className = `msg ${sender}`;
    if (isHtml) div.innerHTML = text;
    else div.textContent = text; // Security: Use textContent for user input
    if (sender === 'bot') div.innerHTML = text; // Allow HTML for bot

    chat.appendChild(div);
    chat.scrollTop = chat.scrollHeight;
}

// 5. 한 줄 감상 기록 로직
function addReflection() {
    const input = document.getElementById('reflection-input');
    const text = input.value.trim();
    if (!text) {
        alert("내용을 입력해주세요!");
        return;
    }

    const list = document.getElementById('reflection-list');
    const item = document.createElement('div');
    item.className = 'reflection-item';

    const now = new Date();
    const timeString = now.toLocaleTimeString('ko-KR', { hour: '2-digit', minute: '2-digit' });

    item.innerHTML = `<strong>익명</strong> <span style="font-size:0.8em; color:#aaa;">${timeString}</span><br>${text}`;

    // 최신 글이 위로 오게
    list.insertBefore(item, list.firstChild);

    input.value = '';
}