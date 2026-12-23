# Guia de platinas

- A cada publicação que muda o app, troque o valor de `VER` no `index.html` e o de `versao.json` pelo mesmo texto novo (por exemplo a data + letra). É isso que faz aparecer o aviso "Nova versão do guia disponível" no app instalado.
- Arquivos do mapa ficam em cache para sempre no aparelho (`sw.js`, cache `platinas-mapa-v1`): se mudar uma imagem do mapa, publique com outro nome de arquivo (ex.: `lordran-2.svg`).
- O `sw.js` guarda só o essencial na instalação. As miniaturas (pacotes `-mini-`) e os mapas grandes são baixados depois pelo `guardarTudo()` do `index.html`, que lê os nomes direto dos dados. Mapa novo em SVG: ponha também na lista `LEVES` do `sw.js`.
