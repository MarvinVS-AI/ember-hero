# Ficha do personagem — Ember Hero

Objetivo: ter o herói desenhado em várias vistas, **sem a espada na mão**, todas no mesmo estilo
e no mesmo tamanho. Essa ficha vira a base de todas as animações (andar, atacar, dash).

## Como usar
1. Use o **Gemini** (geração de imagem) e **anexe `assets/sprites/hero.webp`** em todos os prompts.
2. Gere a **Ficha completa** primeiro. Se as vistas saírem diferentes entre si (armadura, capa ou cor
   mudando), use os prompts das **vistas separadas** e anexe também a ficha que ficou melhor.
3. Salve aqui nesta pasta (`C:\Users\mvini\jogo\assets\ficha_heroi\`) com o nome indicado (.png ou .jpg).
4. O fundo verde é de propósito: eu removo depois.

Regras que valem para tudo (já estão nos prompts): mesmo cavaleiro de capuz, olhos de brasa laranja,
armadura escura azulada, capa vermelha rasgada, tabardo vermelho com cinto dourado, pixel art
detalhada com contorno escuro, **mãos vazias**, pose em pé neutra.

---

## 1. Ficha completa — `ficha_turnaround.png`
```
Character turnaround model sheet of the attached pixel art character. Keep the exact same design: hooded dark knight with glowing ember-orange eyes inside the hood, dark blue-steel layered armor with pointed pauldrons, tattered flowing red cape, red tabard with a golden belt, armored boots. Same detailed dark fantasy pixel art style with dark outline as the attached image. The character holds NO weapon: both hands empty, arms relaxed slightly away from the body. Show 5 views side by side in one row, all the same height, feet on the same ground line, evenly spaced, not overlapping: 1) front view, 2) three-quarter front view facing right, 3) full side profile facing right, 4) three-quarter back view, 5) back view showing the full cape. Neutral standing pose, same proportions in every view. Plain solid pure green background (#00FF00), no floor shadow, no text, no labels, no other objects. Wide image.
```

## 2. Vistas separadas (só se a ficha completa sair inconsistente)
Anexe `hero.webp` **e** a melhor ficha gerada.

### `vista_frente.png`
```
Using the attached character and model sheet as reference, draw this exact same hooded dark knight in a FRONT view, standing neutral, both hands empty (no weapon), arms relaxed slightly away from the body. Same design, colors, armor and red cape, same detailed dark fantasy pixel art style with dark outline. Full body, centered, feet at the bottom. Plain solid pure green background (#00FF00), no shadow, no text.
```

### `vista_tres_quartos.png`
```
Using the attached character and model sheet as reference, draw this exact same hooded dark knight in a THREE-QUARTER view facing right (like the attached sprite), standing neutral, both hands empty (no weapon), arms relaxed. Same design, colors, armor and red cape, same detailed dark fantasy pixel art style with dark outline. Full body, centered, feet at the bottom. Plain solid pure green background (#00FF00), no shadow, no text.
```

### `vista_perfil.png`
```
Using the attached character and model sheet as reference, draw this exact same hooded dark knight in a full SIDE PROFILE view facing right, standing neutral, both hands empty (no weapon), arms relaxed. Same design, colors, armor and red cape, same detailed dark fantasy pixel art style with dark outline. Full body, centered, feet at the bottom. Plain solid pure green background (#00FF00), no shadow, no text.
```

### `vista_costas.png`
```
Using the attached character and model sheet as reference, draw this exact same hooded dark knight in a BACK view, standing neutral, both hands empty (no weapon), showing the full tattered red cape and the back of the hood. Same design, colors and armor, same detailed dark fantasy pixel art style with dark outline. Full body, centered, feet at the bottom. Plain solid pure green background (#00FF00), no shadow, no text.
```

## 3. Espada sozinha — `espada.png`
```
Pixel art of the exact greatsword from the attached character, alone: massive dark steel blade cracked with glowing molten orange fire (#ff9642), black and gold hilt. Drawn perfectly vertical, point up, full length, centered, same detailed dark fantasy pixel art style with dark outline, same pixel scale as the character. Plain solid pure green background (#00FF00), no shadow, no text.
```

---

## Próximo passo (depois da ficha aprovada)
Com a ficha pronta eu monto a folha de animação: idle, andar, dash e ataque, com a espada como peça
separada encaixada na mão. Cada pose nova também sai de prompt com a ficha anexada.

---

## 4. Poses de animação (ficha aprovada: `ficha_turnaround_v2.jpg`)
Anexar sempre `ficha_turnaround_v2.jpg` + `assets/sprites/hero.webp`. Todas na vista **3/4 de frente
virado para a direita** (a 2ª figura da ficha, igual ao `hero.webp`; para a esquerda o jogo espelha).
Cada animação é **uma imagem só, com os quadros lado a lado** (assim saem consistentes entre si).
Espada **nunca** desenhada: no ataque a mão da frente fica **fechada como se segurasse o cabo**, e o
jogo desenha a `espada.png` encaixada nela.

### `pose_idle.png` — parado (4 quadros)
```
Sprite sheet animation strip of the attached character (use the model sheet, second figure: three-quarter front view facing right). IDLE breathing loop, 4 frames in one horizontal row, evenly spaced, not overlapping, every frame the same size and the feet on the same ground line. Frame 1 neutral, frame 2 chest slightly raised and the cape edge swaying a little, frame 3 neutral, frame 4 shoulders slightly lowered and the cape swaying the other way. Very subtle motion. Exact same design: hooded dark knight with glowing ember-orange eyes, dark blue-steel layered armor with pointed pauldrons, tattered red cape, red tabard with golden belt. Both hands EMPTY, no weapon. Same detailed dark fantasy pixel art style with dark outline, same pixel scale in every frame. Plain solid pure green background (#00FF00), no shadow, no text, no frame borders.
```

### `pose_walk.png` — andando (6 quadros)
```
Sprite sheet animation strip of the attached character (use the model sheet, second figure: three-quarter front view facing right). WALK cycle loop, 6 frames in one horizontal row, evenly spaced, not overlapping, every frame the same size and the feet on the same ground line: 1) right foot forward contact, 2) down, weight on right leg, 3) passing, left leg lifting, 4) left foot forward contact, 5) down, weight on left leg, 6) passing, right leg lifting. Arms swing opposite to the legs, the tattered red cape flows behind and moves with the steps. Exact same design: hooded dark knight with glowing ember-orange eyes, dark blue-steel layered armor with pointed pauldrons, tattered red cape, red tabard with golden belt. Both hands EMPTY, no weapon. Same detailed dark fantasy pixel art style with dark outline, same pixel scale in every frame. Plain solid pure green background (#00FF00), no shadow, no text, no frame borders.
```

### `pose_dash.png` — dash (3 quadros)
```
Sprite sheet animation strip of the attached character (use the model sheet, second figure: three-quarter front view facing right). DASH, 3 frames in one horizontal row, evenly spaced, not overlapping, same size, feet on the same ground line: 1) crouch and lean forward ready to burst, 2) fast lunge forward, body leaning strongly to the right, back leg stretched, the tattered red cape whipping straight back horizontally, 3) braking, body upright again, cape still trailing. Exact same design: hooded dark knight with glowing ember-orange eyes, dark blue-steel layered armor with pointed pauldrons, tattered red cape, red tabard with golden belt. Both hands EMPTY, no weapon. Same detailed dark fantasy pixel art style with dark outline, same pixel scale in every frame. Plain solid pure green background (#00FF00), no shadow, no text, no frame borders, no motion lines.
```

### `pose_attack.png` — ataque (5 quadros, sem espada)
```
Sprite sheet animation strip of the attached character (use the model sheet, second figure: three-quarter front view facing right). One-handed heavy overhead SWORD SWING, 5 frames in one horizontal row, evenly spaced, not overlapping, same size, feet on the same ground line. IMPORTANT: draw NO sword and no weapon at all; the front (right) hand is a closed armored fist as if gripping an invisible sword handle. 1) ready: fist low in front of the hip, like the attached sprite, 2) wind-up: front arm raised high above and behind the head, torso twisted back, 3) strike: arm swinging forward at shoulder height, torso turning to the right, front foot stepping forward, 4) follow-through: arm extended low and forward, body leaning forward, cape swinging, 5) recover: arm coming back to the hip. The back arm stays relaxed. Exact same design: hooded dark knight with glowing ember-orange eyes, dark blue-steel layered armor with pointed pauldrons, tattered red cape, red tabard with golden belt. Same detailed dark fantasy pixel art style with dark outline, same pixel scale in every frame. Plain solid pure green background (#00FF00), no shadow, no text, no frame borders, no motion lines.
```

### `pose_attack_v2.png` — ataque refeito (o 1º saiu com preparação fraca e golpe curto)
Anexar também `pose_attack.jpg` (o 1º ataque) como referência do que NÃO fazer na amplitude.
```
Sprite sheet animation strip of the attached character (use the model sheet, second figure: three-quarter front view facing right). A BIG, HEAVY one-handed overhead chop, 5 frames in one horizontal row, evenly spaced with wide gaps, not overlapping, same character size, feet on the same ground line. Draw NO sword and no weapon at all: the front (right) hand is a closed armored fist gripping an invisible sword handle. The motion must be very wide and exaggerated, much bigger than in the attached attack strip:
1) READY: standing, fist low in front of the hip.
2) WIND-UP: front arm lifted straight up and pulled back, the fist clearly ABOVE and BEHIND the top of the hood, elbow high near the head, torso arched backwards, weight on the back leg.
3) STRIKE: arm swinging down diagonally, fist far in front of the chest at shoulder height, arm almost straight, torso turning forward, front foot stepping forward.
4) FOLLOW-THROUGH: arm fully extended DOWN and forward, fist low in front of the front knee, torso bent deeply forward in a lunge, front knee bent, cape flying up behind.
5) RECOVER: straightening up, fist coming back toward the hip.
The back arm stays relaxed at the side. Exact same design: hooded dark knight with glowing ember-orange eyes, dark blue-steel layered armor with pointed pauldrons, tattered red cape, red tabard with golden belt. Same detailed dark fantasy pixel art style with dark outline, same pixel scale in every frame. Plain solid pure green background (#00FF00), no shadow, no text, no frame borders, no motion lines.
```
