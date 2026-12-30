import pathlib
s=pathlib.Path('src')
css=(s/'style.css').read_text()+(s/'social.css').read_text()
js='\n'.join((s/f).read_text() for f in ['core.js','editor.js','widgets.js','social.js','app.js'])
fonts='Outfit:wght@400;600&family=Inter:wght@400;600&family=Nunito:wght@400;700&family=Quicksand:wght@400;600&family=Fredoka:wght@400;600&family=Dancing+Script:wght@600&family=Great+Vibes&family=Playfair+Display:ital,wght@0,600;1,600&family=Cormorant+Garamond:wght@400;600&family=EB+Garamond&family=Zen+Kaku+Gothic+New:wght@400;700&family=Orbitron:wght@500;700&family=Rajdhani:wght@500;700&family=Press+Start+2P&family=Caveat&family=Courier+Prime'
page=f'''<title>Lunário</title>
<meta name="claude:search" content="Espaço de scripts de shifting e Desired Reality no estilo Notion, com editor em blocos e colunas, widgets, moodboard, temas e redes sociais fictícias. Em português.">
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family={fonts}&display=swap">
<style>
{css}</style>
<script>
"use strict";
{js}
</script>
'''
pathlib.Path('lunario.html').write_text(page)
pathlib.Path('dev.html').write_text('<!doctype html><html><head><meta charset=utf8><meta name=viewport content="width=device-width,initial-scale=1"><style>:root{color-scheme:light}body{margin:0}[hidden]{display:none!important}img{max-width:100%}</style></head><body>'+page+'</body></html>')
