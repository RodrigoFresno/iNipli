# iNipli

Recriação fiel para iPhone do app ShiVa3D Nipple Play With Me 1.0.5
(`de.pr0nware.nipplefree`, APK do Rodrigo): malha, texturas e os 5 sons
reais extraídos do pacote, física de drag/swing/shake e score com as
constantes originais lidas dos scripts Lua. Tudo em HD (texturas 2048,
título 1024×2048, splash 1440×2400, render em devicePixelRatio até 3).

- Projeto limpo, só o iNipli: uma teta só, celular em pé, close-up
  original, sem anúncio em nenhuma tela.
- Movimento corrigido em 2026-12-30 pelos pivôs reais do skeleton
  original (`Titte_final_Skeleton000.ske`): joint2 em z=0,3227 e joint3
  em z=0,9849, logo abaixo da capinha do mamilo. O pivô antigo do
  joint3 (z=0,45) dava alavanca 4,2× maior e fazia o movimento
  elástico. Toque em coordenadas ShiVa [-1,1], drag ×60, swing
  power 0,75 / duração 1+distância / amplitude ×3500, como no original.
- Padrão = variante adulta/sem censura do pacote, a pedido do Rodrigo.
  A coberta do app free só abre com `?covered=1`.
- Arrastar a ponta e soltar balança e pontua; chacoalhar o celular por
  mais de 2s toca um dos sons reais (permissão de movimento no Start).
- Tela cheia sem barra preta em cima nem embaixo: status bar
  translúcida, arte ancorada embaixo com blur preenchendo o topo.
- Ícone: `icon.png` (512) e `apple-touch-icon.png` (180) são o upscale
  puro do ícone original, como placeholder — o Rodrigo vai preparar o
  ícone novo dele e é só trocar esses dois arquivos.
- Score salvo no aparelho.

Servir a pasta inteira (index.html + app.js + manifest.webmanifest +
assets/ + sounds/ + ícones + sw.js). Pacote pronto para GitHub Pages;
publicar só com aprovação do Rodrigo.
