# Magic Chess — Rulings

Decisions reached while reviewing [SPELLS.md](SPELLS.md). Where this file and SPELLS.md disagree, this file wins.

## General rules

**Agreed**

- **Base game is standard chess.** Normal moves follow standard rules: you can never leave your own king in check, and checkmate and stalemate work as usual. Spells temporarily modify these rules during a game.
- **Exposed king.** If your opponent's king is in check when your turn starts, you may capture it, and that wins. Normal moves can never cause this. It can only come from spells, for example a Resurrection that brings back a position where a king is exposed.
- **A pawn's first move ends its double step.** Once a pawn has moved in any way, normal or magical (Teleport, a backward step or capture, and so on), it can never advance two squares again. Pawns that enter the board by a spell (Resurrection, Hello Pawn, Shapeshift) can't advance two squares either.
- **Spells are cast before your move, never after.** Your move, if you make one, ends your turn. Some spells end your turn themselves.
- **Several spells per turn** are allowed for now. This may change to one spell per turn.
- **Cards are used up only when cast.** A spell that can't be cast, or that you choose not to cast, stays in your hand.
- **Checkmate ends the game immediately.** No spell can undo it, even if the checkmated player holds one that would have helped. _(Changed: originally it got the 30-second window.)_
- **Game-ending window.** Stalemate and the loss of a king (captured or destroyed, but not by its own side's action) get a 30-second window with both clocks paused. In it, the affected player may cast a spell that undoes the result. If they don't, the result stands.
- **Spells may give check.** A spell may leave the enemy king in check, but your move that turn, if you make one, can never capture the king.
- **Your own king.** You can never end your turn with your own king in check. A spell may expose it only if your move that turn fixes it, so a spell that ends your turn (like Teleport) can't expose it at all.
- **Destroying your own king.** If your own action on your turn destroys your king but not the enemy king, you lose immediately, as by checkmate. There is no 30-second window.
- **Window in draws.** After a stalemate, only the player whose turn it is gets the 30-second window. If a spell destroys both kings, the caster's opponent gets it: if they resurrect their king they win, otherwise it's a draw.
- **Insufficient material** is a draw as in standard chess, even if a player still holds cards that could have changed the material.
- **Threefold repetition** works as in standard chess. Mines, active spells and cards in hand are not part of the position.
- **Fifty-move rule.** The counter resets whenever a piece is added, removed or changes type (e.g. Resurrection, Shapeshift, an instant promotion, or a piece lost to a mine or ghost), and when Mind control moves a pawn.
- **Captures always reset the fifty-move counter**, even by a pawn that has stepped backward. A backward capture doesn't count as stepping backward.
- **Castling** is not allowed:
  - with a king or rook that is frozen, or that you armored yourself;
  - if the king or rook would pass through or land on a ghost or a mine;
  - around the edge of the board with Off the edge.
- **Required moves.** A spell that must be followed by a move can't be cast if it would leave you without a legal move.

**Open**

- _(nothing)_

## Spells

### Teleport

**Agreed**

- **Teleport is the turn's move.** Casting Teleport uses up your move for that turn. You can't make a normal move after it.
- **Must change square.** The target must be a different square from the one the piece is on.
- **Onto an occupied square, both pieces are destroyed.** This applies whatever the pieces are, kings included:
  - A non-king piece teleported onto the enemy king destroys both, and the side that lost its king loses. This is allowed with any piece, even a pinned one, so it can leave the caster's own king exposed. The usual 30-second window applies, so the defender may still undo it, for example with Resurrection.
  - A king teleported onto a non-king piece destroys both, and the caster loses immediately, with no 30-second window.
  - A king teleported onto the enemy king destroys both kings, and the game is a draw.
- **Castling rights.** Teleporting a king or rook loses the castling rights for that piece for the rest of the game, even if it later returns to its home square.
- **Pawns.**
  - A pawn may be teleported onto its own first rank.
  - A pawn teleported onto the last rank promotes immediately.
  - The teleport counts as a teleported pawn's first move, so it can no longer advance two squares.
- **Pinned pieces.** A pinned piece can't be teleported, because that would leave the caster's own king in check. The only exception is teleporting it onto the enemy king (see above).
- **En passant.** A pawn teleported two squares forward can't be captured en passant. Any en passant chance that existed before ends once Teleport is cast.
- **Fifty-move rule.** Mutual destruction counts as a capture, and teleporting a pawn counts as a pawn move. Either one resets the counter.
- **Insufficient material.** Mutual destruction may leave a position neither side can win, such as king against king. That's accepted: it's a draw under the normal rule.

**Open**

- _(nothing)_

### Resurrection

**Agreed**

- **One piece per cast.**
- **Any lost piece counts.** Any of your pieces that has left the board can be resurrected, whether the opponent captured it or a spell destroyed it (including your own spell).
- **Square.** The piece returns to its last square. If that square is occupied, it returns to its own starting square (e.g. the h-rook to h1). If both are occupied, the spell can't be cast. A mine counts as occupying its square.
- **Promoted and shapeshifted pieces** come back as what they were when they were taken, on their original starting square (e.g. a queen promoted from the a-pawn returns to a2). If that square is occupied, they return to their last square instead.
- **No regained rights.** A resurrected king or rook doesn't regain castling rights. A resurrected pawn can't advance two squares.
- **Turn structure.** After casting, you choose whether to make a normal move or end your turn. If you don't move within 30 seconds of casting, your turn ends. Your clock keeps running during those 30 seconds. The limit applies only if Resurrection is the only spell you cast that turn.
- **Casting while in check.** If you're still in check after casting, there is no 30-second limit: you must make a move that gets you out of check, on your normal clock. You can't cast Resurrection if the returning piece would leave you no way out of check.
- **Kings can't return into check.** A king can't be resurrected onto a square where it would be in check. If its last square is attacked, it returns to its starting square instead, if that is free and safe. A king captured on its starting square can't be resurrected. _(For now.)_
- **Magic effects end** when a piece is captured or destroyed. It returns without Freeze, Magic Armor or similar effects, and can move that same turn.

**Open**

- _(nothing)_

### Backward-taking pawns

**Agreed**

- **Lasts the rest of the game** and applies to all your pawns, however they come onto the board (including Resurrection and Hello Pawn).
- **Pawns attack backward too.** Backward diagonals count as attacked squares, so they can give check and the enemy king can't step onto them.
- **Back-rank captures.** A pawn may capture backward onto your own first rank. It doesn't promote there, and from there it can advance only one square.
- **No backward en passant.** En passant captures are only ever made forward.
- **Turn structure.** Casting doesn't change the board, so you must also make a move that turn.

**Open**

- _(nothing)_

### Queen-Knight

**Agreed**

- **Lasts the rest of the game** and applies to all your queens, whenever and however they arrive (promotion, Resurrection, etc.).
- **Can be cast with no queen on the board.** It takes effect once you have one.
- **Knight squares are attacked.** The queen also attacks the eight squares a knight would, for check and king movement.
- **Turn structure.** Casting doesn't change the board, so you must also make a move that turn.

**Open**

- _(nothing)_

### Freeze Piece

**Agreed**

- **Any enemy piece, including the king**, can't move during the opponent's next turn. _(Freezing the king: for now.)_
- **A frozen piece still threatens.** Like a piece pinned to its king, it can't move or capture, but it still gives check and the enemy king can't step onto squares it attacks.
- **A frozen piece can be captured.**
- **No legal moves.** If the freeze leaves the opponent with no legal moves, it's checkmate if they're in check and stalemate if not. The 30-second window applies only to stalemate.
- **Turn structure.** Cast before your move, like every spell. Casting doesn't change the board, so you must also make a move that turn.

**Open**

- _(nothing)_

### Zugzwang skipper

**Agreed**

- **Casting it ends your turn** without a move. This is an exception to the rule that a spell which doesn't change the board must be followed by a move.
- **Not while in check.** You can't skip while your king is in check.
- **Escapes stalemate.** It can be cast in the 30-second window after a stalemate, and the game goes on.
- **Other spells first.** You may cast other spells earlier in the same turn, as long as none of them ended your turn.
- **Draw rules.** A skipped turn counts toward the fifty-move rule, and any chance to capture en passant ends.

**Open**

- _(nothing)_

### Early promotion

**Agreed**

- **Lasts the rest of the game** and applies to all your pawns, however they come onto the board. Only your pawns are affected.
- **Promotion rank** becomes the 7th for White and the 2nd for Black.
- **Pawns already there promote right away** when you cast. That changes the board, so you then choose whether to move or end your turn, as with Resurrection.
- **Pawns placed by spells** (Teleport, Resurrection, Hello Pawn) onto the promotion rank promote immediately.
- **Turn structure.** If nothing promotes when you cast, the board hasn't changed, so you must also make a move.

**Open**

- _(nothing)_

### Turn Back Time

_Formerly "Reverse Opponent Move"._

**Agreed**

- **Undoes the opponent's whole last turn**: their move and every spell they cast that turn. Captured or destroyed pieces return, and lasting spell effects from that turn are removed.
- **Their spell cards come back** to their hand as if never used. Their clock time does **not** come back. The exception is Turn Back Time itself: a turn that included it can be reversed, but that Turn Back Time card stays used up.
- **Only their most recent turn**, never further back.
- **Everything is restored**: castling rights, en passant, the fifty-move counter, and promotions (the piece turns back into a pawn). Clocks are not restored for either player.
- **Must be the first spell of your turn.**
- **Temporary effects return.** Any temporary effect that was active during the reversed turn (e.g. Freeze Piece, Block Opponent Spells) is active again when the opponent replays it. Effects you cast on your own previous turn are back at once and you don't get those cards back: e.g. if you armored your knight, it's armored again and can't move this turn.
- **Repetition.** Positions from the reversed turn no longer count toward threefold repetition.
- **Reversing a turn that began with Turn Back Time** cancels that too: your own earlier turn is back on the board, with its spell effects, and the cards you cast in it are used up again.
- **It's still your turn afterwards.**
- **Usable in the 30-second window**, e.g. to undo a stalemating move or a king capture, but not checkmate.
- **Nothing to reverse.** If the opponent hasn't had a turn yet, it can't be cast, and you keep the card.
- **You must move afterwards.** This is an exception to the rule that a spell which changes the board lets you end your turn without moving.
- **Skipped turns can be reversed.** If the opponent's last turn was only a Zugzwang skipper, reversing it gives them the card back, and it's your move again.

**Open**

- _(nothing)_

### Two in a row

**Agreed**

- **No king captures.** Neither move may capture the king. Checkmate and stalemate are judged only after both moves.
- **Both moves must be legal on their own.** Neither may leave your own king in check.
- **The same piece may move twice.**
- **Both moves are required**, unless you have no legal second move, in which case your turn ends.
- **No spells between the moves.** All spells come before the first move.
- **Board-changing spells use up a move.** Any spell that changes the board and doesn't require a move (Resurrection, Hello Pawn, Shapeshift, Pawn and Mine Sniper, Magic Castling, and Early promotion when it promotes a pawn right away) counts as one of the two moves, whichever is cast first. Casting two of them uses both moves and ends your turn, unless your king is in check. Teleport still ends your turn by itself. _(For now.)_
- **En passant** is available on the first move only. _(For now.)_
- **Being captured en passant.** If a pawn double-steps on the first move, the opponent may still capture it en passant on their turn, if the pawn is still there and the square it skipped is empty.
- **Draw rules.** Each move counts separately toward the fifty-move rule, and a position after either move counts toward threefold repetition. _(For now.)_

**Open**

- _(nothing)_

### Mind control

**Agreed**

- **Any direction.** The enemy piece moves to any of the 8 neighboring squares, ignoring its normal movement. It can't land on one of its own side's pieces, but it can land on one of yours, capturing it.
- **Not while you're in check** (from the spell text).
- **Your own king.** The spell may expose your king only if your move that turn fixes it. Otherwise it can't be cast that way.
- **Their king** can be moved, but not into check (and so never into checkmate).
- **Their pawns** can be pushed in any direction. A pawn pushed onto its last rank promotes, and the caster chooses the piece. A moved pawn loses its double step.
- **Castling.** Moving their king or a rook costs them castling rights for that piece.
- **You must move afterwards.** Moving their piece is not your move.

- **May give check** by moving another of their pieces (e.g. pulling a blocker out of the way of your rook), but your move that turn can't capture the king. _(Changed: originally not allowed.)_

**Open**

- _(nothing)_

### Off the edge

**Agreed**

- **All four edges**, including diagonal moves through a corner.
- **All pieces may wrap** (including knights, kings, and pawn captures).
- **Pawns off their first rank.** A pawn on your first rank may capture backward (with Backward-taking pawns) or step backward (with Backward-walking pawns) off the edge and come out on the far rank, where it promotes immediately.
- **Once around at most.** A piece can't return to or pass its own starting square. Blocking works as usual along the wrapped path.
- **Same turn.** It applies to the move you make in the turn you cast it. Wrapping is optional, but the card is used either way.
- **Check.** Only the actual move wraps. Afterwards the wrapped lines don't count as attacks, and the move can't capture the king.
- **Turn structure.** Casting doesn't change the board, so you must also make a move.

**Open**

- _(nothing)_

### Ghost

**Agreed**

- **No taking the king.** Passing through a ghost can't capture the enemy king.
- **Any enemy piece, including the king**, can be ghosted. Passing through isn't capturing.
- **The ghost still attacks.** It's still their piece and still threatens squares. Your pieces can only pass through it.
- **Landing on the ghost** destroys your piece when the ghost turns solid at the end of your turn. Your king may do this too, but you then lose immediately, with no 30-second window. You get a warning first and can choose a different move.
- **Pawns** may double-step through a ghost. A pawn that moves straight onto the ghost is destroyed.
- **Your own pieces can be ghosted too** (new). Your other pieces may pass through it, but the ghosted piece can't move that turn. No piece may stop on your own ghost.
- **Turn structure.** Casting doesn't change the board, so you must also make a move.

**Open**

- _(nothing)_

### Pawn and Mine Sniper

_Formerly "Pawn Sniper"._

**Agreed**

- **Destroys one enemy pawn or one landmine**, anywhere on the board.
- **May give check** (e.g. sniping the only pawn between your bishop and their king), but your move that turn can't capture the king. _(Changed: originally not allowed.)_
- **Can be used to escape check**, by sniping a pawn that's giving check.
- **Turn structure.** The board changes, so you choose whether to move or end your turn.
- **Any mine**, yours or the opponent's, can be sniped.
- **Draw rules.** Sniping a pawn counts as a capture and resets the fifty-move counter. Sniping a mine doesn't, since no piece is removed.

**Open**

- _(nothing)_

### Magic Landmine

**Agreed**

- **Visible to both players** (for now).
- **Only stopping on it sets it off.** Sliding over it or double-stepping past it doesn't.
- **Any piece is destroyed**, yours or theirs. Kings can never land on a mine (see below). No warning: you can see the mine, so moving onto it means losing that piece.
- **Except your own king's safety.** You can't move a piece onto a mine if losing that piece would leave your own king in check.
- **Legal moves include this.** Moves made illegal by a mine don't count as legal moves, so this can produce stalemate or checkmate.
- **Arriving by spell** (Teleport, Mind control, Resurrection, Hello Pawn) generally sets it off too. Details per spell come with the spell-against-spell review.
- **Lasts until set off** or sniped (see Pawn and Mine Sniper).
- **Mine on mine.** Placing a mine on a square that already holds a mine, yours or the opponent's, destroys both, leaving a clear square. _(For now.)_
- **Turn structure.** You must still make a move after placing it.
- **Your own king can't step onto a mine.** No spell can put a king on a mine either.

**Open**

- _(nothing)_

### Block Opponent Spells

_Formerly "Stop Offensive Spells"; reworked._

**Agreed**

- **Blocks all spells for the opponent's next turn**, with two exceptions:
  - Turn Back Time is allowed.
  - Resurrection is allowed, but only to bring back their king.
- **Lasting effects** of spells cast earlier keep working. Only new casts are blocked.
- **Turn structure.** You must make a move after casting.

**Open**

- _(nothing)_

### Shapeshift

**Agreed**

- **Any non-king piece of yours, queens included,** permanently becomes a pawn, bishop, knight or rook.
- **Pawns on awkward ranks.** A piece turned into a pawn on your first rank stays there and can advance only one square. One turned into a pawn on the promotion rank (including the 7th with Early promotion) promotes immediately, to any piece including a queen.
- **No double step** for a pawn created by Shapeshift.
- **Castling.** A shapeshifted rook loses its castling rights. A piece turned into a rook never gains them.
- **May give check**, but your move that turn can't capture the king.
- **Turn structure.** The board changes, so you choose whether to move or end your turn.

**Open**

- _(nothing)_

### Magic Armor

**Agreed**

- **Enemy pieces can be armored too.** You then can't capture that piece, but your opponent moves and uses it normally on their next turn, captures included. Armor is defensive, not a way to freeze an enemy piece.

- **An armored king** follows normal check rules: it still can't move into check or stay in check.
- **Still threatens.** An armored piece still gives check and keeps the enemy king off the squares it attacks.
- **Lasts until the caster's next turn starts.**
- **Blocks every spell aimed at it**, whoever casts it: it can't be a Teleport target, frozen, moved by Mind control, turned into a ghost, sniped or shapeshifted. You keep the card. Early promotion still works, because it isn't aimed at one piece.
- **Doesn't protect a piece from its own move.** If your opponent armored your piece and you move it onto a mine or ghost, it is destroyed.
- **Turn structure.** Casting doesn't change the board, so you must also make a move.

- **Your own armored piece can't move at all** while armored, so it can't capture either.

**Open**

- _(nothing)_

### Backward-walking pawns

**Agreed**

- **Lasts the rest of the game** and applies to all your pawns.
- **One square back at a time**, never two. Backward steps can't capture.
- **Onto your first rank** is allowed. From there the pawn advances only one square.
- **Fifty-move rule.** Once a pawn has stepped backward, none of its moves reset the counter any more, forward moves included. Captures are the exception: they always reset it. Pawns that could step back but never have still reset it with their forward moves.
- **Turn structure.** Casting doesn't change the board, so you must also make a move.

**Open**

- _(nothing)_

### Hello Pawn

**Agreed**

- **Summons one of your pawns** onto any empty square.
- **On the promotion rank** (including the 7th with Early promotion), it promotes immediately to any piece you choose, queens included.
- **On your first rank** it's allowed, and it advances one square at a time.
- **No double step**, even on its starting rank.
- **May give check** or block a check on your own king.
- **Onto a mine** is allowed: the pawn and the mine are both destroyed. This is a way to clear a mine.
- **Fifty-move rule.** Summoning resets the counter.
- **Turn structure.** The board changes, so you choose whether to move or end your turn.

**Open**

- _(nothing)_

### Magic Castling

Power 4 _(for now)_. Added after the original list.

**Agreed**

- **Swaps two of your own pieces**, any pair, each landing on the other's square.
- **Clear straight line.** The two pieces must be on the same rank, file or diagonal, with every square between them empty. Neighboring pieces always qualify. Pieces, ghosts (yours or the opponent's) and mines on the line all block it.
- **Not while in check.** (A swap leaves the same squares occupied, so it could never block a check anyway.)
- **The king.** If one of the pieces is the king, it may not pass through or land on an attacked square, judged on the board after the swap. If either piece can't make the swap, the spell can't be cast at all.
- **Other pieces** may swap through and onto attacked squares.
- **Your own king** can never be left in check (General rules).
- **Castling rights.** A king that swaps loses castling on both sides; a rook that swaps loses its own right.
- **Pawns.** A swapped pawn counts as having moved, so it can never double-step afterwards, even if it lands on its own second rank. A pawn landing on its last rank promotes immediately (on the 7th too, with Early promotion). A pawn landing on its own first rank advances one square at a time. A swap is never a double step, so it gives no en passant.
- **May give check** or checkmate.
- **Ends your turn**: it counts as your move. With Two in a row it counts as one of the two moves, so cast first it still leaves your second move.
- **Fifty-move rule.** The counter resets if one of the two pieces is a pawn.
- **Stalemate.** It can be cast in the stalemate window, since it ends your turn legally.

**With other spells**

- **Freeze, your own Magic Armor, your own ghost.** A piece that can't move this turn can't swap.
- **Magic Armor from your opponent** doesn't limit your piece: it can swap as normal. Armor's limits apply only to a piece you armored yourself.
- **Off the edge.** If cast first, the line may wrap round the board, which uses up the wrap.
- **Block Opponent Spells** stops it as usual. **Turn Back Time** reverses it, restoring castling rights. For **Resurrection**, a swapped piece's last square is its new square.

**Open**

- _(nothing)_

### Pay to Draw

Power 5. Added after the original list. In random draws like any other card: a player who can't use it has simply been unlucky.

**Agreed**

- **Ends the game in a draw at once**, cast on your own turn like any spell (other spells may come first that turn). There is no 30-second window afterwards, so nothing can undo it.
- **Not** while you're in check, once your king has been captured or destroyed, or once a result is already on the board (checkmate, stalemate, a lost king). It can't save a decided game.
- **During the first two moves** it's allowed, and counts as a draw with payment, not an abort.
- **Block Opponent Spells** stops it, like any other spell.
- **Against a person:** the caster pays the opponent 1,000 ChessBucks, plus the draw reward the caster would otherwise have earned. The opponent also keeps their own draw reward. Cards are kept as in any draw: unused inventory cards, plus one unused random card of each player's choice. Pay to Draw itself counts as a card used.
- **Who can cast it against a person:** both players need accounts, the caster needs at least 1,000 ChessBucks, and each account may cast it once a day. _(For now.)_
- **Against the computer** it's free and has no daily limit, so players can try it out.
- **Bots never cast it.** It's there for players to practise with. _(For now.)_

**Open**

- _(nothing)_

## Spell interactions

### Teleport with other spells

**Agreed**

- **Two in a row.** Teleport ends your turn even after Two in a row, so the second move is lost.
- **Ghost.** Teleporting onto an enemy ghost follows the Ghost rule: your piece is destroyed and theirs survives. Your own ghosted piece can't be teleported (it can't move that turn).
- **Mind control.** Teleport can be the move you must make after Mind control.
- **Freeze.** A frozen piece can't be teleported. A frozen enemy piece can be a Teleport target (both destroyed).
- **Magic Armor.** An armored piece, yours or theirs, can't be a Teleport target, and you keep the card. Your own armored piece can't be teleported.
- **Landmine.** Teleporting onto a mine destroys your piece and the mine. Not allowed if losing the piece would leave your king in check, and never with your king.
- **Resurrection.** Pieces destroyed by Teleport can be resurrected; their last square is the Teleport target square. You may cast Resurrection and then Teleport in the same turn, with Teleport as your move.
- **Turn Back Time** undoes a Teleport completely: both destroyed pieces return, and the caster gets the Teleport card back.
- **Early promotion.** A pawn teleported onto the 7th rank promotes.
- **Block Opponent Spells** blocks Teleport.
- **After a spell that gives check** (e.g. Mind control), you may still teleport a piece onto the enemy king. The rule that your move can't capture the king doesn't apply to Teleport.
- **Your piece armored by your opponent** can be teleported to any other square. If it lands on another piece or a mine, the usual rules apply and both are destroyed, despite its armor.
- **Backward-walking pawns.** Teleporting a pawn resets the fifty-move counter even if that pawn has stepped backward before.

**Open**

- _(nothing)_

### Resurrection with other spells

**Agreed**

- **Teleport.** See "Teleport with other spells".
- **Two in a row.** Resurrection counts as one of the two moves, whichever spell is cast first, so you make one normal move afterwards.
- **Landmine.** A mine counts as occupying its square, so a resurrected piece never lands on one.
- **Hello Pawn.** A summoned pawn's starting square is the square it was summoned on.
- **Promotion rank.** A pawn resurrected onto its promotion rank promotes immediately.
- **Spells that require a move.** If you also cast one that turn, in either order, you must make the move.
- **Pawn and Mine Sniper, Mind control, Ghost.** Pieces lost to these can be resurrected.
- **Turn Back Time** undoes a Resurrection completely: the piece leaves the board again, and the caster gets the card back.

**Open**

- _(nothing)_

### Freeze Piece with other spells

**Agreed**

- **Teleport, Resurrection, castling.** See those sections and "General rules".
- **Magic Armor.** An armored piece can't be frozen, and you keep the card.
- **Mind control.** You may freeze an enemy piece and then move it with Mind control in the same turn. It stays frozen on its new square. _(For now.)_
- **Shapeshift and Early promotion** can change or promote a frozen piece, since neither is a move. The piece stays frozen.
- **Turn Back Time.** If you reverse the turn in which a piece was frozen, it is frozen again when that turn is replayed.

**Open**

- _(nothing)_

### Zugzwang skipper with other spells

**Agreed**

- **Spells that require a move.** The skip counts as that move.
- **Two in a row.** The skip ends your whole turn, so both moves are lost.
- **Turn Back Time, Freeze Piece, Block Opponent Spells.** See those spells' sections.

**Open**

- _(nothing)_

### Early promotion with other spells

**Agreed**

- **Mind control.** If your opponent pushes your pawn onto your early promotion rank, it promotes and your opponent chooses the piece.
- **Mines and ghosts.** A pawn that lands on a mine or ghost on its promotion rank is destroyed as a pawn, without promoting, so Resurrection brings it back as a pawn. This also applies without Early promotion.
- **Magic Armor.** An armored pawn already on the promotion rank still promotes when you cast Early promotion, and stays armored.

**Open**

- _(nothing)_

### Two in a row with other spells

**Agreed**

- **Teleport, Resurrection, Zugzwang skipper, board-changing spells.** See "Two in a row" and those spells' sections.
- **Ghost** lasts for both moves. A piece may land on the ghost with the first move and leave safely with the second, because the ghost turns solid only at the end of your turn.
- **Off the edge** applies only to the move directly after casting, which is the first move.
- **Two copies** may be cast in the same turn, giving three moves. _(For now.)_

**Open**

- _(nothing)_

### Mind control with other spells

**Agreed**

- **Landmine.** You can push an enemy piece onto a mine, which destroys both, but never the king.
- **Magic Armor.** An armored piece can't be moved by Mind control, and you can't push an enemy piece onto your own armored piece.
- **Off the edge.** If you cast Off the edge first, Mind control can push an enemy piece around the edge of the board (e.g. from h5 to a5). That uses up the wrap: your own move that turn can't wrap too.
- **Teleport, Freeze Piece, Early promotion.** See those spells' sections.

**Open**

- _(nothing)_

### Other spell combinations

**Agreed**

- **En passant onto a mine.** If the square a pawn skipped holds a mine, an en passant capture happens as normal: the double-stepped pawn is captured, then your pawn is destroyed by the mine, and the mine is gone.
- **Hello Pawn, then Shapeshift.** You may summon a pawn and shapeshift it in the same turn.
- **Block Opponent Spells and the 30-second window.** If the blocked player gets the window (after a stalemate or losing their king), their spells are still blocked, except Turn Back Time and Resurrection of their king.

**Open**

- _(nothing)_
