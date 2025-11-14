// ===== Tabuleiro inicial =====
let board = [
  ["♜","♞","♝","♛","♚","♝","♞","♜"],
  ["♟","♟","♟","♟","♟","♟","♟","♟"],
  ["","","","","","","",""],
  ["","","","","","","",""],
  ["","","","","","","",""],
  ["","","","","","","",""],
  ["♙","♙","♙","♙","♙","♙","♙","♙"],
  ["♖","♘","♗","♕","♔","♗","♘","♖"]
];

let selected = null;
let turn = "white";
let gameOver = false;
let capturedByPlayer = [];
let capturedByAI = [];
let playerScore = 0;
let aiScore = 0;

// Pontuação
const pieceValue = { "♙":1,"♘":3,"♗":3,"♖":5,"♕":9 };

// Elementos do DOM
const boardDiv = document.getElementById("board");
const turnDisplay = document.getElementById("turn");
const statusDisplay = document.getElementById("status");
const playerScoreSpan = document.getElementById("player-score");
const aiScoreSpan = document.getElementById("ai-score");

// ===== Funções utilitárias =====
function isWhite(p){return ["♙","♖","♘","♗","♕","♔"].includes(p);}
function isBlack(p){return ["♟","♜","♞","♝","♛","♚"].includes(p);}

// ===== Renderizar tabuleiro =====
function drawBoard(){
  boardDiv.innerHTML = "";
  for(let r=0;r<8;r++){
    for(let c=0;c<8;c++){
      const square=document.createElement("div");
      square.classList.add("square");
      square.classList.add((r+c)%2===0?"light":"dark");
      square.dataset.row=r;
      square.dataset.col=c;
      const piece=board[r][c];
      if(piece)square.textContent=piece;
      square.addEventListener("click",()=>selectSquare(r,c));
      boardDiv.appendChild(square);
    }
  }
}

// ===== Seleção e movimento =====
function selectSquare(r,c){
  if(turn!=="white"||gameOver)return;
  const piece=board[r][c];
  if(selected){
    const [fr,fc]=selected;
    if(fr===r&&fc===c){selected=null; drawBoard(); return;}
    movePiece(fr,fc,r,c);
    selected=null;
  }else if(piece && isWhite(piece)){
    selected=[r,c];
    drawBoard();
    boardDiv.children[r*8+c].classList.add("selected");
  }
}

// ===== Movimentos legais =====
function legalMoves(r,c){
  const piece=board[r][c];
  const moves=[];
  if(!piece)return moves;
  const black=isBlack(piece);

  // Peão
  if(piece==="♙" || piece==="♟"){
    const dir=piece==="♙"?-1:1;
    const startRow=piece==="♙"?6:1;
    if(board[r+dir][c]==="")moves.push([r+dir,c]);
    if(r===startRow && board[r+dir][c]==="" && board[r+dir*2][c]==="")moves.push([r+dir*2,c]);
    for(const dc of [-1,1]){
      const nr=r+dir,nc=c+dc;
      if(nr>=0 && nr<8 && nc>=0 && nc<8){
        const target=board[nr][nc];
        if(target && (isWhite(target)!==isWhite(piece))) moves.push([nr,nc]);
      }
    }
  }

  // Cavalo
  else if(piece==="♘" || piece==="♞"){
    const jumps=[[2,1],[1,2],[-1,2],[-2,1],[-2,-1],[-1,-2],[1,-2],[2,-1]];
    for(const [dr,dc] of jumps){
      const nr=r+dr,nc=c+dc;
      if(nr>=0&&nr<8&&nc>=0&&nc<8){
        const target=board[nr][nc];
        if(!target||isWhite(target)!==isWhite(piece)) moves.push([nr,nc]);
      }
    }
  }

  // Torre
  else if(piece==="♖" || piece==="♜"){
    const dirs=[[1,0],[-1,0],[0,1],[0,-1]];
    for(const [dr,dc] of dirs){
      let nr=r+dr,nc=c+dc;
      while(nr>=0&&nr<8&&nc>=0&&nc<8){
        const target=board[nr][nc];
        if(!target) moves.push([nr,nc]);
        else {if(isWhite(target)!==isWhite(piece)) moves.push([nr,nc]); break;}
        nr+=dr; nc+=dc;
      }
    }
  }

  // Bispo
  else if(piece==="♗" || piece==="♝"){
    const dirs=[[1,1],[1,-1],[-1,1],[-1,-1]];
    for(const [dr,dc] of dirs){
      let nr=r+dr,nc=c+dc;
      while(nr>=0&&nr<8&&nc>=0&&nc<8){
        const target=board[nr][nc];
        if(!target) moves.push([nr,nc]);
        else {if(isWhite(target)!==isWhite(piece)) moves.push([nr,nc]); break;}
        nr+=dr; nc+=dc;
      }
    }
  }

  // Rainha
  else if(piece==="♕" || piece==="♛"){
    const dirs=[[1,0],[-1,0],[0,1],[0,-1],[1,1],[1,-1],[-1,1],[-1,-1]];
    for(const [dr,dc] of dirs){
      let nr=r+dr,nc=c+dc;
      while(nr>=0&&nr<8&&nc>=0&&nc<8){
        const target=board[nr][nc];
        if(!target) moves.push([nr,nc]);
        else {if(isWhite(target)!==isWhite(piece)) moves.push([nr,nc]); break;}
        nr+=dr; nc+=dc;
      }
    }
  }

  // Rei
  else if(piece==="♔" || piece==="♚"){
    const dirs=[[1,0],[-1,0],[0,1],[0,-1],[1,1],[1,-1],[-1,1],[-1,-1]];
    for(const [dr,dc] of dirs){
      const nr=r+dr,nc=c+dc;
      if(nr>=0&&nr<8&&nc>=0&&nc<8){
        const target=board[nr][nc];
        if(!target||isWhite(target)!==isWhite(piece)){
          if(!wouldBeInCheck(r,c,nr,nc,piece)) moves.push([nr,nc]);
        }
      }
    }
  }

  return moves;
}

// ===== Move peça =====
function movePiece(fr,fc,tr,tc){
  const piece=board[fr][fc];
  const target=board[tr][tc];

  // Captura rei
  if(target==="♚") return endGame("Você venceu!");
  if(target==="♔") return endGame("Você perdeu!");

  // Atualizar captura e pontuação
  if(target){
    if(isWhite(piece)){capturedByPlayer.push(target); playerScore+=pieceValue[target]||0;}
    else{capturedByAI.push(target); aiScore+=pieceValue[target]||0;}
    updateCaptured();
  }

  board[tr][tc]=piece;
  board[fr][fc]="";
  drawBoard();

  turn=turn==="white"?"black":"white";
  turnDisplay.textContent=turn==="white"?"Sua vez (Brancas)":"Vez do computador...";

  if(turn==="black") setTimeout(computerMove,700);
}

// ===== Computador simples =====
function computerMove(){
  if(gameOver) return;
  const moves=getAllMoves("black");
  if(moves.length===0) return endGame("Empate por afogamento!");
  let bestMove=null, bestScore=-Infinity;
  for(const [fr,fc,tr,tc] of moves){
    const target=board[tr][tc];
    let score=0;
    if(target && isWhite(target)) score=pieceValue[target]||0;
    if(score>bestScore){bestScore=score; bestMove=[fr,fc,tr,tc];}
  }
  if(!bestMove) bestMove=moves[Math.floor(Math.random()*moves.length)];
  movePiece(bestMove[0],bestMove[1],bestMove[2],bestMove[3]);
}

// ===== Obter todos os movimentos =====
function getAllMoves(color){
  const moves=[];
  for(let r=0;r<8;r++){
    for(let c=0;c<8;c++){
      const piece=board[r][c];
      if(!piece) continue;
      if((color==="white"&&isWhite(piece))||(color==="black"&&isBlack(piece))){
        for(const [tr,tc] of legalMoves(r,c)) moves.push([r,c,tr,tc]);
      }
    }
  }
  return moves;
}

// ===== Verifica se movimento colocaria rei em cheque =====
function wouldBeInCheck(fr,fc,tr,tc,piece){
  const temp=board[tr][tc];
  board[tr][tc]=piece;
  board[fr][fc]="";
  const inCheck=isKingInCheck(isWhite(piece)?"white":"black");
  board[fr][fc]=piece;
  board[tr][tc]=temp;
  return inCheck;
}

// ===== Verifica se rei está em cheque =====
function isKingInCheck(color){
  let kingPos=null;
  for(let r=0;r<8;r++){
    for(let c=0;c<8;c++){
      const p=board[r][c];
      if((color==="white" && p==="♔")||(color==="black" && p==="♚")) kingPos=[r,c];
    }
  }
  if(!kingPos) return true;
  for(let r=0;r<8;r++){
    for(let c=0;c<8;c++){
      const p=board[r][c];
      if(!p) continue;
      if((color==="white" && isBlack(p)) || (color==="black" && isWhite(p))){
        const moves=legalMoves(r,c);
        for(const [mr,mc] of moves) if(mr===kingPos[0] && mc===kingPos[1]) return true;
      }
    }
  }
  return false;
}

// ===== Atualizar capturas =====
function updateCaptured(){
  document.getElementById("captured-by-player").textContent=capturedByPlayer.join(" ");
  document.getElementById("captured-by-ai").textContent=capturedByAI.join(" ");
  playerScoreSpan.textContent=playerScore;
  aiScoreSpan.textContent=aiScore;
}

// ===== Fim de jogo =====
function endGame(msg){
  gameOver=true;
  turnDisplay.textContent="Fim de jogo";
  statusDisplay.textContent=msg;
}

// ===== Inicialização =====
drawBoard();
