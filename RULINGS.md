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
- **Game-ending window.** Every game-ending result (checkmate, stalemate, king capture) gets a 30-second window with both clocks paused. In it, the losing player may cast a spell that undoes the result. If they don't, the result stands.
- **Spells may give check.** A spell may leave the enemy king in check, but your move that turn, if you make one, can never capture the king.
- **Your own king.** You can never end your turn with your own king in check. A spell may expose it only if your move that turn fixes it, so a spell that ends your turn (like Teleport) can't expose it at all.

**Open**

- _(nothing)_

## Spells

### Teleport

**Agreed**

- **Teleport is the turn's move.** Casting Teleport uses up your move for that turn. You can't make a normal move after it.
- **Must change square.** The target must be a different square from the one the piece is on.
- **Onto an occupied square, both pieces are destroyed.** This applies whatever the pieces are, kings included:
  - A non-king piece teleported onto the enemy king destroys both, and the side that lost its king loses. This is allowed with any piece, even a pinned one, so it can leave the caster's own king exposed. The usual 30-second window applies, so the defender may still undo it, for example with Resurrection.
  - A king teleported onto a non-king piece destroys both, and the side that lost its king loses.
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
- **Square.** The piece returns to its last square. If that square is occupied, it returns to its own starting square (e.g. the h-rook to h1). If both are occupied, the spell can't be cast.
- **Promoted and shapeshifted pieces** come back as what they were when they were taken, on their original starting square (e.g. a queen promoted from the a-pawn returns to a2).
- **No regained rights.** A resurrected king or rook doesn't regain castling rights. A resurrected pawn can't advance two squares.
- **Turn structure.** After casting, you choose whether to make a normal move or end your turn. If you don't move within 30 seconds of casting, your turn ends. Your clock keeps running during those 30 seconds.
- **Kings can't return into check.** A king can't be resurrected onto a square where it would be in check.

**Open**

- _(nothing)_

### Backward-taking pawns

**Agreed**

- **Lasts the rest of the game** and applies to all your pawns, however they come onto the board (including Resurrection and Hello Pawn).
- **Pawns attack backward too.** Backward diagonals count as attacked squares, so they can give check and the enemy king can't step onto them.
- **Back-rank captures.** A pawn may capture backward onto your own first rank. It doesn't promote there, and from there it can advance only one square.
- **Turn structure.** Casting doesn't change the board, so you must also make a move that turn.

**Open**

- Backward en passant. Leaning: not allowed.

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

- **Any enemy piece, including the king**, can't move during the opponent's next turn.
- **A frozen piece still threatens.** Like a piece pinned to its king, it can't move or capture, but it still gives check and the enemy king can't step onto squares it attacks.
- **A frozen piece can be captured.**
- **No legal moves.** If the freeze leaves the opponent with no legal moves, it's checkmate if they're in check and stalemate if not. The 30-second window applies.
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
- **Their spell cards come back** to their hand as if never used. Their clock time does **not** come back.
- **Only their most recent turn**, never further back.
- **Everything is restored**: castling rights, en passant, the fifty-move counter, and promotions (the piece turns back into a pawn). Clocks are not restored for either player.
- **It's still your turn afterwards.**
- **Usable in the 30-second window**, e.g. to undo a mating move or a king capture.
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
- **En passant** is available on the first move only. _(For now.)_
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
- **Landing on the ghost** destroys your piece when the ghost turns solid at the end of your turn. Your king may do this too, but first you get a warning and can choose a different move.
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
- **Any piece is destroyed**, yours or theirs, kings included. No warning: you can see the mine, so moving onto it means losing that piece.
- **Except your own king's safety.** You can't move a piece onto a mine if losing that piece would leave your own king in check.
- **Legal moves include this.** Moves made illegal by a mine don't count as legal moves, so this can produce stalemate or checkmate.
- **Arriving by spell** (Teleport, Mind control, Resurrection, Hello Pawn) generally sets it off too. Details per spell come with the spell-against-spell review.
- **Lasts until set off** or sniped (see Pawn and Mine Sniper).
- **Mine on mine.** Placing a mine on a square that already holds a mine, yours or the opponent's, destroys both, leaving a clear square. _(For now.)_
- **Turn structure.** You must still make a move after placing it.
- **Your own king can't step onto a mine.** A king is destroyed by a mine only if a spell puts it there (e.g. the opponent's Mind control; to be checked in the spell-against-spell review).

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
- **Blocks spells aimed at it**, e.g. Teleport onto it fails. Other spells: in the spell-against-spell review.
- **Turn structure.** Casting doesn't change the board, so you must also make a move.

- **Your own armored piece can't move at all** while armored, so it can't capture either.

**Open**

- _(nothing)_

### Backward-walking pawns

**Agreed**

- **Lasts the rest of the game** and applies to all your pawns.
- **One square back at a time**, never two. Backward steps can't capture.
- **Onto your first rank** is allowed. From there the pawn advances only one square.
- **Fifty-move rule.** Once a pawn has stepped backward, none of its moves reset the counter any more, forward moves included. Pawns that could step back but never have still reset it with their forward moves.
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

**Open**

- _(nothing)_
