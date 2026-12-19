# Magic Chess — Spells and Rules

## General rules

Each player has three power-ups he can use during the game. he can either determine what they'll be in advance by picking them from his inventory, or by getting 3 random ones at the start of the game. Unused power-ups at the end of a game will be saved in a player's inventory, under certain conditions (not sure yet what they should be)

We need to limit spamming games to collect more spell-cards. maybe require a certain number of moves before you can keep the cards? Maybe a certain amount of time?

In any case, if you bring cards in from your inventory, they should be marked as such, and returned there.

You can use the in-game gold to purchase spell-cards for your inventory, how it will work isn't clear. Maybe assign a power-value to each card and make the more powerful ones cost more in-game gold? Maybe have a mid-tier pricing for a gamble where you can get a random card.

There has to be a cost to using the cards. first in-game time. My first thought is that each time you use a spell, half your remaining time is cut in half. If we do power rankings for the spells, we can make it so a more powerful card takes away more time than a less-powerful one. Also -- divide powers into offensive and defensive, and maybe do something with that. If you win without using your cards it's more valuable than winning with them -- for now let's say 50 points for no cards, 25 for one card, 20 for two cards, 10 for three cards. Lose and you gain no gold.

Since some of the spells can create check, or even checkmate situations, it's probably best to have the taking of the king as an ender. But not entirely -- since there are spells that can resurrect pieces. Regarding turn ends -- if you have a spell that changes the position in any way, the player should be able to choose if he wants to make a move as well or just end the turn. If the spell doesn't change the position, you have to make a move as well as using the spell.

You can use as many spells as you want, but only when your turn is active.

Since there are spells that can undo a game-ending condition such as taking the king or stalemate, the system needs to be aware of what spells each player has and only end the game if they're not used. In these cases, the player who needs to use a spell to avoid losing should be given 30 seconds to do so (regular timers are paused) and if he doesn't, he loses. If he chooses to not use it, the regular result stands (it's not a resignation. If it was stalemate before, it still is. If his king was captured and it was going to be checkmate, it's checkmate).

## Spell summary

Power level: higher means more powerful. Type: O = offensive, D = defensive, B = both (generally).

| Spell | Power | Type |
|---|---|---|
| [Teleport](#teleport) | 5 | Mainly O |
| [Resurrection](#resurrection) | 5 | D |
| [Backward-taking pawns](#backward-taking-pawns) | 2 | Mainly O |
| [Queen-Knight](#queen-knight) | 2 | O |
| [Freeze Piece](#freeze-piece) | 3 | B |
| [Zugzwang skipper](#zugzwang-skipper) | 1 | D |
| [Early promotion](#early-promotion) | 2 | O |
| [Turn Back Time](#turn-back-time) | 5 | D |
| [Two in a row](#two-in-a-row) | 4 | O |
| [Mind control](#mind-control) | 4 | Mainly O |
| [Off the edge](#off-the-edge) | 2 | B |
| [Ghost](#ghost) | 3 | O |
| [Pawn and Mine Sniper](#pawn-and-mine-sniper) | 3 | O |
| [Magic Landmine](#magic-landmine) | 2 | D |
| [Stop Offensive Spells](#stop-offensive-spells) | 4 | D |
| [Shapeshift](#shapeshift) | 4 | O |
| [Magic Armor](#magic-armor) | 4 | D |
| [Backward-walking pawns](#backward-walking-pawns) | 2 | D |
| [Hello Pawn](#hello-pawn) | 3 | B |

## Spells

### Teleport
**Power 5 · Mainly O**

You can teleport any of your own chess pieces on the board to any other square. You cannot teleport the piece to its current square. If you teleport the piece to a square that's occupied -- both pieces are annihilated. Yes, you can teleport your piece to a square with another of your own pieces on it and destroy them both. If you use a non-king piece an teleport to the other king's square -- it's checkmate for you. If you do it to your own king, it's checkmate for you opponent.

If you teleport your king into the other king's square, it's a draw.

If you teleport your king to an occupied square that doesn't have the other king in it -- checkmate for them. If you teleport your king to an empty square into a position that would otherwise be checkmate if they had just made a move, they get an opportunity to take your king (which would be checkmate of course). same goes for if you teleport the king to a position where it's in regular check. if you teleport a non-king piece in a way that creates a discovered check on your own king -- they get a shot to take your king, UNLESS you you teleported the piece to the other guy's king's square (since that would result in their kind being destroyed and you'd win). If you teleported your piece to a square that checks their king, but in doing so created a discovered check on your own king, too bad for you -- they get a chance to take your king. If they don't, you can take theirs next turn.

### Resurrection
**Power 5 · D**

This allows you to bring back any piece taken by your opponent -- including if they just took your king. If the king is taken, the system should first check if the player has a negating power-up before giving a win. The piece will be resurrected to the last square it was on. If that square is occpied, the piece is ressurrected to its home square. If both are occupied, sorry -- you have to wait for them to not be.

### Backward-taking pawns
**Power 2 · Mainly O**

Your pawns can now take pieces that are diagonally behind them. other than that, their movement is the same.

### Queen-Knight
**Power 2 · O**

In addition to its regular movements, your queen can now move like a knight as well

### Freeze Piece
**Power 3 · B**

You can freeze one of your opponents pices in place for the next turn. If applies only to their next turn and only to one piece. If this results in them not having any legal moves, then it's stalemate.

### Zugzwang skipper
**Power 1 · D**

You can use this to skip a turn without moving any pieces. Especially useful if you feel like you're in a zugzwang.

### Early promotion
**Power 2 · O**

For the rest of the game, your pawns will now promote when they reach the 7th or 2nd row instead of the end-ones.

### Turn Back Time
**Power 5 · D**

You get to use this to reverse your opponent's last move, basically giving them one less turn. Any pieces taken will be ressurrected.

### Two in a row
**Power 4 · O**

You get to make two moves in your current turn instead of just one.

### Mind control
**Power 4 · Mainly O**

Regardless of how the pieces actually move, you get to move any of your opponents one square. This does not apply if that square is already occpied by an opponent's piece, but you can use it to force him to take one of your pieces. You can't use this power if your king is currently in check (not even to remove or block the check). If you use this to create a check or mate on your own king, and don't block or take the checking piece, next turn the opponent can take your king.

### Off the edge
**Power 1 · B**

for the next turn, you can move one piece off the edge of the board and have it continue to the other edge and beyond. For example, if we have a white rook on c6, and there's a white bishop on c5, we can move the rook beyond c8 and it will emerge on the other end, so we can place it on c1, c2, c3 or c4.

### Ghost
**Power 3 · O**

for one move, you can make one of your opponent's pieces into a "ghost" so that your piece can pass through it as if it weren't there. The piece stops being a ghost once it's the opponent's turn again. You can use this to take the king and checkmate. This is not a teleport:

1. if there's more than one piece blocking the way, the second piece still blocks you
2. you can't move infinite squares. only as many as your piece can naturally move.

If you make a piece a ghost, and then place your own piece on that square, then when your turn ends the opponent's piece becomes solid again and your piece is destroyed. Their piece lives. This is not the teleporter mutual-destruction.

### Pawn and Mine Sniper
**Power 3 · O**

You can use this to magically destroy one of your opponents pawns.

### Magic Landmine
**Power 2 · D**

You can place a landine on any unoccupied square on the board. If either you or your opponent step on it, your piece is desroyed and the mine is gone.

### Stop Offensive Spells
**Power 4 · D**

For his next two turns after you use this spell, your opponent can't use any offensive spells. Any lasting ones he used before (such as landmine) will still be in effect.

### Shapeshift
**Power 4 · O**

You can permanently turn any non-king piece of yours into a pawn, bishop, knight or rook.

### Magic Armor
**Power 4 · D**

using this on any piece will prevent it from being taken or destroyed during this turn and your opponent's coming turn. This will prevent most magic damage, and can prevent spells from working. For example, if your opponent tries to teleport a piece to a square with an armored piece on it, the teleport won't execute. However, this piece is now also unable to take other pieces while the armor lasts.

### Backward-walking pawns
**Power 2 · D**

Your pawns can now walk backwards as well as forwards. They can still only take forwards diagonally.

### Hello Pawn
**Power 3 · B**

You can summon a pawn onto any non-occupied square. If you summon it onto the last rank, it will be able to promote.
