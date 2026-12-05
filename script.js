const shapes = [
    // I
    [
        [0, 0, 0, 0],
        [1, 1, 1, 1],
        [0, 0, 0, 0],
        [0, 0, 0, 0],
    ],
    // J
    [
        [1, 0, 0],
        [1, 1, 1],
        [0, 0, 0],
    ],
    // L
    [
        [0, 0, 1],
        [1, 1, 1],
        [0, 0, 0],
    ],
    // O
    [
        [1, 1],
        [1, 1],
    ],
    // S
    [
        [0, 1, 1],
        [1, 1, 0],
        [0, 0, 0],
    ],
    // T
    [
        [1, 1, 1],
        [0, 1, 0],
        [0, 0, 0],
    ],
    // Z
    [
        [1, 1, 0],
        [0, 1, 1],
        [0, 0, 0],
    ],
];

const shape_colors = [
    "#00bcd4",
    "#485fe5",
    "#ff9800",
    "#ffeb38",
    "#4caf50",
    "#a629bc",
    "#f44336",
];

const color_sidebar_border = "#ddd";
const color_empty_block = "#343434";
const color_game_over_overlay = "#000000bb";
const color_font = "#fff";

const block_size = 46;
const block_background = "#292929";

const gravity_speed = 1;
const gravity_acceleration = 0.00001;
const gravity_threshold = 1000; // After reaching this progress, the piece moves down.

const grid_columns = 10;
const grid_rows = 20;

const sidebar_border = 20;
const sidebar_width_blocks = 6;

const max_dt = 100; // Maximum frame delta time in ms

const input_repeat_threshold = 400;
const input_repeat_interval = 5;

const key_to_input_type = {
    ArrowLeft: "moveLeft",
    ArrowRight: "moveRight",
    ArrowDown: "moveDown",
    ArrowUp: "rotate",
    " ": "hardDrop", 
    r: "restart",
};

const grid_width = grid_columns * block_size;
const grid_height = grid_rows * block_size;

const sidebar_width = sidebar_width_blocks * block_size;
const sidebar_content_x = grid_width + sidebar_border + block_size;
const sidebar_content_y = block_size;

const canvas_width = grid_width + sidebar_border + sidebar_width;
const canvas_height = grid_height;

const block_empty = -1;

const input_state_initial = 0;
const input_state_charging = 1;
const input_state_repeating = 2;

function initCanvas() {
    const canvas = document.getElementById('game');
    canvas.width = canvas_width;
    canvas.height = canvas_height;
    canvas.style.visibility = 'visible';

    return canvas.getContext('2d');
}

function makeEmptyGrid() {
    return Array.from({ length: grid_rows }, () => 
        Array(grid_columns).fill(block_empty)
    );
}

// Returns random value from {0, 1, ..., n - 1}
function getRandomIndex(n) {
    return Math.floor(Math.random() * n);
}

function getRandomShapeId() {
    return getRandomIndex(shapes.length);
}

function createCurrentPiece(shapeId) {
    const shape = shapes[shapeId];

    return {
        shapeId,
        shape,
        position: {
          x: getRandomIndex(grid_columns - shape[0].length + 1), 
          y: 0,
        },
    };
}

function getInitialState() {
    const initialShapeId = getRandomShapeId();

    return {
        isGameOver: false,
        score: 0,
        gravity: {
            progress: 0,
            speed: gravity_speed,
        },
        currentPiece: createCurrentPiece(initialShapeId),
        nextShapeId: getRandomShapeId(),
        grid: makeEmptyGrid(),
    };
}

function canGridFitShape(grid, shape, shapeX, shapeY) {
    return shape.every((row, i) => {
        const gridY = shapeY + i;

        return row.every((isSolid, j) => {
            if (!isSolid) {
                return true;
            }

            // Below the floor
            if (gridY >= grid.length) {
                return false;
            }

            // Outside the walls
            const gridX = shapeX + j;
            if (gridX < 0 || gridX >= grid[0].length) {
                return false;
            }

            // Finally, check if the place is free
            return grid[gridY][gridX] === block_empty;
        });
    });
}

function moveCurrentPiece(grid, currentPiece, moveX, moveY) {
    const {shape, position} = currentPiece;
    const {x, y} = position;

    const canMove = canGridFitShape(grid, shape, x + moveX, y + moveY)

    if (canMove) {
      position.x += moveX;
      position.y += moveY;
    }

    return canMove;
}

function rotate(shape) {
    return Array.from({ length: shape[0].length }, (_, i) =>  
        Array.from(
            { length: shape.length },
            (_, j) => shape[shape.length - 1 - j][i]
        )
    );
}

function rotateCurrentPiece(grid, currentPiece) {
    const {shape, position} = currentPiece;

    const newShape = rotate(shape);

    if (canGridFitShape(grid, newShape, position.x, position.y)) {
        currentPiece.shape = newShape;
    }
}

function handleInputState(input, dt) {
    if (!input) {
        return false;
    }

    input.timer += dt;

    switch(input.state) {
        case input_state_initial:
            input.state = input_state_charging;
            return true;

        case input_state_charging:
          const isCharged = input.timer >= input_repeat_threshold;
          if (isCharged) {
                input.state = input_state_repeating;
                input.timer = 0;
          }

            return isCharged;

        case input_state_repeating:
          const shouldRepeat = input.timer >= input_repeat_interval;
          if (shouldRepeat) {
            input.timer = 0;
          }

          return shouldRepeat;
    }
}

function updateCurrentPiece(state, inputs, dt) {
    const { grid, currentPiece } = state;

    const isInputActive = (inputType) => handleInputState(inputs[inputType], dt);

    if (isInputActive('moveLeft')) {
        moveCurrentPiece(grid, currentPiece, -1, 0);
    }

    if (isInputActive('moveRight')) {
        moveCurrentPiece(grid, currentPiece, 1, 0);
    }

    if (isInputActive('rotate')) {
        rotateCurrentPiece(grid, currentPiece);
    }

    if (isInputActive('moveDown')) {
        moveCurrentPieceDown(state);
    }

    if (isInputActive('hardDrop')) {
        while (moveCurrentPieceDown(state)) {
    }
}
}

function attachToGrid(grid, currentPiece) {
    const { shapeId, shape, position } = currentPiece;

    for (let i = 0; i < shape.length; i++) {
        for (let j = 0; j < shape[0].length; j++) {
            if (shape[i][j]) {
                grid[position.y + i][position.x + j] = shapeId;
            }
        }
    }
}

function clearCompleteLines(grid) {
    let clearedLines = 0;

    for (let i = grid.length - 1; i >= 0; i--) {
        if (grid[i].every(cell => cell !== block_empty)) {
            clearedLines++;
        } else if (clearedLines > 0) {
            grid[i + clearedLines] = [...grid[i]];
        }
    }

    // Clear the top rows
    for (let i = 0; i < clearedLines; i++) {
        grid[i].fill(block_empty);
    }

    return clearedLines;
}

function handleCurrentPieceLanding(state) {
    attachToGrid(state.grid, state.currentPiece);

    const clearedLines = clearCompleteLines(state.grid);
    state.score += clearedLines;

    const newPiece = createCurrentPiece(state.nextShapeId);
    const {shape, position} = newPiece;

    if (canGridFitShape(state.grid, shape, position.x, position.y)) {
        state.currentPiece = newPiece;
        state.nextShapeId = getRandomShapeId();
    } else {
        state.isGameOver = true;
    }
}

function moveCurrentPieceDown(state) {
    state.gravity.progress = 0;

    const didMove = moveCurrentPiece(state.grid, state.currentPiece, 0, 1);
    if (!didMove) {
        handleCurrentPieceLanding(state)

    }

    return didMove;
}

function updateGravity(state, dt) {
    state.gravity.speed += gravity_acceleration * dt;
    state.gravity.progress += state.gravity.speed * dt;

    if (state.gravity.progress >= gravity_threshold) {
        moveCurrentPieceDown(state);
    }
}

function resetGameState(state) {
    Object.assign(state, getInitialState());
}

function update(state, inputs, dt) {
    if (state.isGameOver) {
        if (inputs.restart) {
          resetGameState(state);
        }
    } else {
        updateCurrentPiece(state, inputs, dt);
        updateGravity(state, dt);
    }
}

function drawBlock(ctx, color, x, y) {
    ctx.fillStyle = color;
    ctx.fillRect(x + 1, y + 1, block_size - 1, block_size - 1);
}

function drawShape(ctx, shape, colorId, x, y) {
    const color = shape_colors[colorId];

    for (let i = 0; i < shape.length; i++) {
        for (let j = 0; j < shape[0].length; j++) {
            if (shape[i][j]) {
                drawBlock(ctx, color, x + j * block_size, y + i * block_size);
            }
        }
    }
}

function render(ctx, state) {
    ctx.fillStyle = block_background;
    ctx.fillRect(0, 0, canvas_width, canvas_height);

    const { grid, currentPiece, nextShapeId } = state;

    for (let i = 0; i < grid.length; i++) {
        for (let j = 0; j < grid[0].length; j++) {
            const colorId = grid[i][j];

            const color = colorId === block_empty ? color_empty_block : shape_colors[colorId];

            drawBlock(ctx, color, j * block_size, i * block_size);
        }
    }

    drawShape(
        ctx,
        currentPiece.shape,
        currentPiece.shapeId,
        currentPiece.position.x * block_size,
        currentPiece.position.y * block_size,
    )

    drawShape(
        ctx, 
        shapes[nextShapeId], 
        nextShapeId, 
        sidebar_content_x, 
        block_size
    );

    ctx.fillStyle = color_sidebar_border;
    ctx.fillRect(grid_width, 0, sidebar_border, canvas_height);

    ctx.font = 'bold 32px Arial';
    ctx.fillStyle = color_font;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';

    const score = `${state.score}`.padStart(7, '0');
    ctx.fillText('Score:', sidebar_content_x, sidebar_content_y + block_size * 5);
    ctx.fillText(score, sidebar_content_x, sidebar_content_y + block_size * 6);

    if (state.isGameOver) {
        ctx.fillStyle = color_game_over_overlay;
        ctx.fillRect(0, 0, grid_width, grid_height);

        ctx.fillStyle = color_font;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('Game over', grid_width / 2, grid_height / 2);
    }
}

function startCollectingInputs(inputs) {
    function handleKeyEvent(event, inputValue) {
        if (event.repeat) {
            return;
        }

        const inputType = key_to_input_type[event.key]
        if (inputType) {
            inputs[inputType] = inputValue;
        }
    }

    window.addEventListener('keydown', (event) => handleKeyEvent(event, { state: input_state_initial, timer: 0 })
    );
    window.addEventListener('keyup', (event) => handleKeyEvent(event, undefined));
}

function main() {
    const ctx = initCanvas();
    const state = getInitialState();
    const inputs = {};

    startCollectingInputs(inputs);

    let previousTime = performance.now();

    function loop(currentTime) {
        const dt = Math.min(currentTime - previousTime, max_dt);
        previousTime = currentTime;

        update(state, inputs, dt);
        render(ctx, state);

        console.log(inputs.moveLeft);

        requestAnimationFrame(loop);
    }

    requestAnimationFrame(loop);
}

main();