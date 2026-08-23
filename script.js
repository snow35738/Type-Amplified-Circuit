// --- 1. 常數與狀態 ---
const BOARD_SIZE = 4;
const MAX_SAME_PIECE_COUNT = 8;

let boardState = [
    [null, null, null, null],
    [null, null, null, null],
    [null, null, null, null],
    [null, null, null, null]
];

// 右側數值陣列 (預設為 null 保持空白)
let valueBoardState = [
    [null, null, null, null],
    [null, null, null, null],
    [null, null, null, null],
    [null, null, null, null]
];

let currentEquipPosition = null;
let currentCategory = "IL";

// ⭐ 全小寫 exa 資料夾
const FIXED_EQUIPS = {
    shoes:  { row: 0, col: 0, name: "鞋子", img: "exa/4.png", ports: [true, true, true, true] },
    gloves: { row: 0, col: 3, name: "手套", img: "exa/3.png", ports: [true, true, true, true] },
    bottom: { row: 3, col: 0, name: "褲子", img: "exa/2.png", ports: [true, true, true, true] },
    top:    { row: 3, col: 3, name: "上衣", img: "exa/1.png", ports: [true, true, true, true] }
};

// ⭐ 全小寫 tl 資料夾與檔名
const TL_PIECES = [
    { id: "I-1",  img: "tl/i-1.png",  ports: [true, false, true, false],  isC: false, cat: "IL" },
    { id: "I-2",  img: "tl/i-2.png",  ports: [false, true, false, true],  isC: false, cat: "IL" },
    { id: "L-1",  img: "tl/l-1.png",  ports: [true, true, false, false],  isC: false, cat: "IL" },
    { id: "L-2",  img: "tl/l-2.png",  ports: [false, true, true, false],  isC: false, cat: "IL" },
    { id: "L-3",  img: "tl/l-3.png",  ports: [false, false, true, true],  isC: false, cat: "IL" },
    { id: "L-4",  img: "tl/l-4.png",  ports: [true, false, false, true],  isC: false, cat: "IL" },

    { id: "T-1",  img: "tl/t-1.png",  ports: [false, true, true, true],   isC: false, cat: "T" },
    { id: "T-2",  img: "tl/t-2.png",  ports: [true, false, true, true],   isC: false, cat: "T" },
    { id: "T-3",  img: "tl/t-3.png",  ports: [true, true, false, true],   isC: false, cat: "T" },
    { id: "T-4",  img: "tl/t-4.png",  ports: [true, true, true, false],   isC: false, cat: "T" },

    { id: "T-1c", img: "tl/t-1c.png", ports: [false, true, true, true],   isC: true,  cat: "Tc" },
    { id: "T-2c", img: "tl/t-2c.png", ports: [true, false, true, true],   isC: true,  cat: "Tc" },
    { id: "T-3c", img: "tl/t-3c.png", ports: [true, true, false, true],   isC: true,  cat: "Tc" },
    { id: "T-4c", img: "tl/t-4c.png", ports: [true, true, true, false],   isC: true,  cat: "Tc" }
];

window.addEventListener("DOMContentLoaded", () => {
    renderBoard();
    renderValueBoard();
    renderTLInventory();

    document.getElementById("equip-select").addEventListener("change", handleEquipmentChange);
    document.getElementById("reset-btn").addEventListener("click", resetBoard);
    
    document.getElementById("team-skill-chk").addEventListener("change", () => {
        const connectedCells = checkPipelineConnections();
        calculateTotalStats(connectedCells);
    });

    document.querySelectorAll(".tab-btn").forEach(btn => {
        btn.addEventListener("click", (e) => {
            document.querySelectorAll(".tab-btn").forEach(b => b.classList.remove("active"));
            e.target.classList.add("active");
            currentCategory = e.target.dataset.cat;
            renderTLInventory();
        });
    });
});

function getCountOfPiece(pieceId) {
    let count = 0;
    for (let r = 0; r < BOARD_SIZE; r++) {
        for (let c = 0; c < BOARD_SIZE; c++) {
            if (boardState[r][c] && boardState[r][c].id === pieceId) {
                count++;
            }
        }
    }
    return count;
}

function getTotalPlacedPuzzleCount() {
    let count = 0;
    for (let r = 0; r < BOARD_SIZE; r++) {
        for (let c = 0; c < BOARD_SIZE; c++) {
            if (boardState[r][c] && !boardState[r][c].isLocked) {
                count++;
            }
        }
    }
    return count;
}

function renderTLInventory() {
    const invEl = document.getElementById("tl-inventory");
    invEl.innerHTML = "";

    const filteredPieces = TL_PIECES.filter(p => p.cat === currentCategory);

    filteredPieces.forEach(piece => {
        const usedCount = getCountOfPiece(piece.id);

        const container = document.createElement("div");
        container.classList.add("puzzle-item-container");

        const div = document.createElement("div");
        div.classList.add("puzzle-item");
        div.draggable = true;
        div.dataset.id = piece.id;

        div.innerHTML = `<img src="${piece.img}" alt="${piece.id}" title="${piece.id}">`;

        div.addEventListener("dragstart", (e) => {
            e.dataTransfer.setData("text/plain", piece.id);
        });

        const label = document.createElement("div");
        label.classList.add("piece-count-label");
        label.textContent = `${usedCount}/${MAX_SAME_PIECE_COUNT}`;

        container.appendChild(div);
        container.appendChild(label);
        invEl.appendChild(container);
    });
}

function renderBoard() {
    const connectedCells = checkPipelineConnections();
    const boardTable = document.getElementById("board");
    boardTable.innerHTML = "";

    for (let r = 0; r < BOARD_SIZE; r++) {
        const tr = document.createElement("tr");
        for (let c = 0; c < BOARD_SIZE; c++) {
            const td = document.createElement("td");
            td.dataset.row = r;
            td.dataset.col = c;
            const cellData = boardState[r][c];

            if (cellData) {
                td.innerHTML = `<img src="${cellData.img}" alt="${cellData.name}" title="${cellData.name}">`;
                if (cellData.isLocked) {
                    td.classList.add("locked-cell");
                } else if (connectedCells.has(`${r},${c}`)) {
                    td.classList.add("connected-cell");
                }
            } else {
                td.textContent = `(${r},${c})`;
            }

            td.addEventListener("dragover", handleDragOver);
            td.addEventListener("dragleave", handleDragLeave);
            td.addEventListener("drop", handleDrop);

            td.addEventListener("contextmenu", (e) => {
                e.preventDefault();
                if (boardState[r][c] && !boardState[r][c].isLocked) {
                    boardState[r][c] = null;
                    renderBoard();
                    renderValueBoard();
                    renderTLInventory();
                }
            });

            tr.appendChild(td);
        }
        boardTable.appendChild(tr);
    }

    calculateTotalStats(connectedCells);
}

function renderValueBoard() {
    const valueBoardTable = document.getElementById("value-board");
    valueBoardTable.innerHTML = "";

    for (let r = 0; r < BOARD_SIZE; r++) {
        const tr = document.createElement("tr");
        for (let c = 0; c < BOARD_SIZE; c++) {
            const td = document.createElement("td");
            const cellData = boardState[r][c];
            const isLocked = cellData && cellData.isLocked;
            const isC = cellData && cellData.isC;

            if (isLocked) {
                td.classList.add("locked-cell");
                td.innerHTML = `<span style="color:#d32f2f; font-size:12px;">裝備鎖定</span>`;
            } else if (isC) {
                td.innerHTML = `<span style="color:#00897b; font-weight:bold; font-size:14px;">複製</span>`;
                td.style.backgroundColor = "#e0f2f1";
            } else {
                const input = document.createElement("input");
                input.type = "number";
                input.min = "0.5";
                input.max = "1.0";
                input.step = "0.1";
                input.placeholder = "0.5~1";
                input.dataset.row = r;
                input.dataset.col = c;
                
                const currentVal = valueBoardState[r][c];
                input.value = (currentVal !== undefined && currentVal !== null) ? currentVal : "";
                input.classList.add("value-input");

                const onInputHandler = (e) => {
                    let raw = e.target.value;
                    if (raw === "") {
                        valueBoardState[r][c] = null;
                    } else {
                        valueBoardState[r][c] = parseFloat(raw);
                    }
                    const connectedCells = checkPipelineConnections();
                    calculateTotalStats(connectedCells);
                };

                const onChangeHandler = (e) => {
                    let raw = e.target.value;
                    if (raw !== "") {
                        let val = parseFloat(raw);
                        if (isNaN(val) || val < 0.5) val = 0.5;
                        if (val > 1.0) val = 1.0;
                        e.target.value = val;
                        valueBoardState[r][c] = val;
                    } else {
                        valueBoardState[r][c] = null;
                    }
                    const connectedCells = checkPipelineConnections();
                    calculateTotalStats(connectedCells);
                };

                input.addEventListener("input", onInputHandler);
                input.addEventListener("change", onChangeHandler);

                const unitSpan = document.createElement("span");
                unitSpan.classList.add("val-unit");
                unitSpan.textContent = "%";

                td.appendChild(input);
                td.appendChild(unitSpan);
            }

            tr.appendChild(td);
        }
        valueBoardTable.appendChild(tr);
    }
}

function handleDragOver(e) {
    e.preventDefault();
    e.currentTarget.classList.add("drag-over");
}

function handleDragLeave(e) {
    e.currentTarget.classList.remove("drag-over");
}

function handleDrop(e) {
    e.preventDefault();
    const td = e.currentTarget;
    td.classList.remove("drag-over");

    const row = parseInt(td.dataset.row);
    const col = parseInt(td.dataset.col);

    if (boardState[row][col] && boardState[row][col].isLocked) {
        alert("⚠️ 該位置已鎖定固定裝備，無法放置拼圖！");
        return;
    }

    const pieceId = e.dataTransfer.getData("text/plain");
    const piece = TL_PIECES.find(p => p.id === pieceId);
    if (!piece) return;

    const isSamePieceReplacment = (boardState[row][col] && boardState[row][col].id === pieceId);
    if (!isSamePieceReplacment && getCountOfPiece(pieceId) >= MAX_SAME_PIECE_COUNT) {
        alert(`⚠️ 拼圖【${pieceId}】已達單種放置上限 (${MAX_SAME_PIECE_COUNT} 塊)！`);
        return;
    }

    boardState[row][col] = {
        id: piece.id,
        name: piece.id,
        img: piece.img,
        ports: piece.ports,
        isC: piece.isC,
        isLocked: false
    };

    renderBoard();
    renderValueBoard();
    renderTLInventory();
}

function checkPipelineConnections() {
    const connectedSet = new Set();
    if (!currentEquipPosition) return connectedSet;

    const startRow = currentEquipPosition.row;
    const startCol = currentEquipPosition.col;
    const equipCell = boardState[startRow][startCol];
    if (!equipCell) return connectedSet;

    const directions = [
        { dir: 0, dr: -1, dc: 0, opposite: 2 },
        { dir: 1, dr: 0, dc: 1, opposite: 3 },
        { dir: 2, dr: 1, dc: 0, opposite: 0 },
        { dir: 3, dr: 0, dc: -1, opposite: 1 }
    ];

    const queue = [{ r: startRow, c: startCol }];
    const visited = new Set();
    visited.add(`${startRow},${startCol}`);

    while (queue.length > 0) {
        const { r, c } = queue.shift();
        const currentTile = boardState[r][c];

        directions.forEach(({ dir, dr, dc, opposite }) => {
            if (currentTile.ports[dir]) {
                const nr = r + dr;
                const nc = c + dc;

                if (nr >= 0 && nr < BOARD_SIZE && nc >= 0 && nc < BOARD_SIZE) {
                    const neighborTile = boardState[nr][nc];
                    const neighborKey = `${nr},${nc}`;

                    if (
                        neighborTile && 
                        !visited.has(neighborKey) &&
                        neighborTile.ports[opposite] === true
                    ) {
                        visited.add(neighborKey);
                        if (!neighborTile.isLocked) {
                            connectedSet.add(neighborKey);
                        }
                        queue.push({ r: nr, c: nc });
                    }
                }
            }
        });
    }

    return connectedSet;
}

function calculateTotalStats(connectedCells) {
    document.getElementById("puzzle-count").textContent = getTotalPlacedPuzzleCount();
    document.getElementById("stat-connected").textContent = connectedCells.size;

    let totalValue = 0;

    const directions = [
        { dir: 0, dr: -1, dc: 0, opposite: 2 },
        { dir: 1, dr: 0, dc: 1, opposite: 3 },
        { dir: 2, dr: 1, dc: 0, opposite: 0 },
        { dir: 3, dr: 0, dc: -1, opposite: 1 }
    ];

    connectedCells.forEach(key => {
        const [r, c] = key.split(",").map(Number);
        const tile = boardState[r][c];
        
        if (tile) {
            if (tile.isC) {
                let connectedLineCount = 0;

                directions.forEach(({ dir, dr, dc, opposite }) => {
                    if (tile.ports[dir]) {
                        const nr = r + dr;
                        const nc = c + dc;
                        if (nr >= 0 && nr < BOARD_SIZE && nc >= 0 && nc < BOARD_SIZE) {
                            const neighbor = boardState[nr][nc];
                            if (neighbor && neighbor.ports[opposite] === true) {
                                connectedLineCount++;
                            }
                        }
                    }
                });

                totalValue += (connectedLineCount * 0.5);
            } else {
                const val = Number(valueBoardState[r][c]);
                totalValue += (isNaN(val) || val === null ? 0.0 : val);
            }
        }
    });

    document.getElementById("stat-total-value").textContent = `${totalValue.toFixed(2)}%`;

    const selectKey = document.getElementById("equip-select").value;
    const isGloves = (selectKey === "gloves");
    const isTeamSkillChecked = document.getElementById("team-skill-chk").checked;
    const teamSkillValueEl = document.getElementById("stat-team-skill-value");

    if (isGloves && isTeamSkillChecked) {
        const teamSkillVal = totalValue * 0.8;
        teamSkillValueEl.textContent = `${teamSkillVal.toFixed(2)}%`;
    } else {
        teamSkillValueEl.textContent = isGloves ? "未勾選" : "未啟用";
    }
}

function handleEquipmentChange(e) {
    const selectedKey = e.target.value;
    const glovesOptionBox = document.getElementById("gloves-option-box");
    const teamSkillChk = document.getElementById("team-skill-chk");

    if (selectedKey === "gloves") {
        glovesOptionBox.style.display = "block";
    } else {
        glovesOptionBox.style.display = "none";
        teamSkillChk.checked = false;
    }

    if (currentEquipPosition) {
        const { row, col } = currentEquipPosition;
        boardState[row][col] = null;
        currentEquipPosition = null;
    }

    if (selectedKey !== "none" && FIXED_EQUIPS[selectedKey]) {
        const equip = FIXED_EQUIPS[selectedKey];

        boardState[equip.row][equip.col] = {
            id: selectedKey,
            name: equip.name,
            img: equip.img,
            ports: equip.ports,
            isLocked: true
        };

        currentEquipPosition = { row: equip.row, col: equip.col };
    }

    renderBoard();
    renderValueBoard();
    renderTLInventory();
}

function resetBoard() {
    for (let r = 0; r < BOARD_SIZE; r++) {
        for (let c = 0; c < BOARD_SIZE; c++) {
            boardState[r][c] = null;
            valueBoardState[r][c] = null;
        }
    }
    currentEquipPosition = null;
    document.getElementById("equip-select").value = "none";
    document.getElementById("gloves-option-box").style.display = "none";
    document.getElementById("team-skill-chk").checked = false;

    renderBoard();
    renderValueBoard();
    renderTLInventory();
}