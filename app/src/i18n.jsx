import { createContext, useContext, useState, useCallback, useEffect } from 'react'

// ── Brazilian Portuguese dictionary (keys are the English source strings) ──────
// Missing keys fall back to English, so partial coverage never breaks the UI.
// Use {var} placeholders with t('...', { var: value }).
const PT = {
  // Header / nav
  'Analysis': 'Análise',
  'Interview Prep': 'Preparação para Entrevista',
  'Switch analysis': 'Trocar de análise',
  'Pro': 'Pro',
  '+ New Analysis': '+ Nova Análise',
  'New analysis': 'Nova análise',
  'Builder': 'Construtor',
  'Switch journey': 'Trocar de jornada',
  'Back to journeys': 'Voltar às jornadas',

  // Job picker — hide / restore
  'Hide': 'Ocultar',
  'Show': 'Mostrar',
  "I'll get them next time": 'Na próxima vai!',
  'Swipe right to bring one back': 'Arraste para a direita para trazer de volta',

  // New Analysis — cancel mid-run
  'Cancel analysis': 'Cancelar análise',
  'Cancel this analysis?': 'Cancelar esta análise?',
  'The match in progress will be discarded.': 'A análise em andamento será descartada.',
  'Keep going': 'Continuar',
  'Yes, cancel': 'Sim, cancelar',

  // Journey landing ("Choose your journey")
  'Pay it forward · AI for Good': 'Passe adiante · IA pro Bem',
  'Choose your journey': 'Escolha sua jornada',
  'Publish your website, score your resume, get interview ready, all free — pay it forward for the next person on the journey. #AIforGood':
    'Publique seu site, avalie seu currículo, prepare-se para a entrevista, tudo grátis — passe adiante para a próxima pessoa na jornada. #IAproBem',
  'Enterprise': 'Enterprise',
  'Free · pay it forward': 'Grátis · passe adiante',
  'The Comeback': 'A Retomada',
  'I was just laid off': 'Acabei de ser demitido',
  'Years of real experience, suddenly between roles. Revamp your résumé, stand up a personal site, and get your story straight — fast.':
    'Anos de experiência real, de repente entre empregos. Renove seu currículo, crie um site pessoal e organize sua história — rápido.',
  'Fit-gap analysis on any job': 'Análise de compatibilidade em qualquer vaga',
  'Tailored, ATS-ready résumé': 'Currículo sob medida, pronto para ATS',
  'A portfolio site that positions you': 'Um site de portfólio que te posiciona',
  'Start my comeback': 'Começar minha retomada',
  'The Job Search': 'A Busca por Emprego',
  'I’m actively applying': 'Estou aplicando regularmente',
  'Score every role, close your gaps, and walk into each interview with a plan — cue cards, a live mock, and a Special-Delivery prep dossier.':
    'Avalie cada vaga, feche suas lacunas e entre em cada entrevista com um plano — cartões de apoio, um simulado ao vivo e um dossiê de preparação "Entrega Especial".',
  'Question cue cards & live mock': 'Cartões de perguntas e simulado ao vivo',
  'The “Special Delivery” Prep Package': 'O Pacote de Preparação "Entrega Especial"',
  'Interview tracker rolodex': 'Rolodex de acompanhamento de entrevistas',
  'Prep my next interview': 'Preparar minha próxima entrevista',
  'The Recruiter': 'O Recrutador',
  'I place candidates': 'Eu coloco candidatos',
  'Capture every role across your clients, pool your candidates, and see exactly how each one stacks up — and how to prep them to win.':
    'Capture cada vaga dos seus clientes, reúna seus candidatos e veja exatamente como cada um se compara — e como prepará-los para vencer.',
  'Roles across all your clients': 'Vagas de todos os seus clientes',
  'Rank candidates vs. any JD': 'Classifique candidatos para qualquer vaga',
  'Generate interview kits at scale': 'Gere kits de entrevista em escala',
  'Open Recruiter Mode': 'Abrir o Modo Recrutador',
  "I'm rooting for you!": 'Estou torcendo por você!',
  'Add your résumé first — upload a PDF or pick a saved one in the Starting Block. The sample job is just for browsing.':
    'Adicione seu currículo primeiro — envie um PDF ou escolha um salvo no Ponto de Partida. A vaga de exemplo é só para explorar.',
  'No readable text in {file} — scanned images can’t be used. Try an original PDF or a .txt export.':
    'Nenhum texto legível em {file} — imagens escaneadas não funcionam. Tente um PDF original ou um arquivo .txt.',
  '{file} isn’t supported — upload a PDF or .txt file.':
    '{file} não é suportado — envie um arquivo PDF ou .txt.',
  'Enhance with AI': 'Aprimorar com IA',
  'crop, lighting & sharpness': 'enquadramento, iluminação e nitidez',

  // Builder previews — placeholder content (résumé sketch + website draft)
  '<Candidate Name>': '<Nome do Candidato>',
  'sample · sketch': 'amostra · rascunho',
  'Your Name': 'Seu Nome',
  'Your Target Role': 'Seu Cargo-Alvo',
  'City, Country': 'Cidade, País',
  'City': 'Cidade',
  'you@email.com': 'voce@email.com',
  'linkedin.com/in/you': 'linkedin.com/in/voce',
  'Your tailored professional summary will appear here — a few sharp sentences positioning you for this exact role.':
    'Seu resumo profissional sob medida aparecerá aqui — algumas frases certeiras posicionando você para esta vaga.',
  'Skill one': 'Habilidade um', 'Skill two': 'Habilidade dois', 'Skill three': 'Habilidade três',
  'Skill four': 'Habilidade quatro', 'Skill five': 'Habilidade cinco', 'Skill': 'Habilidade',
  'A quantified achievement will appear here.': 'Uma conquista quantificada aparecerá aqui.',
  'Another standout result will appear here.': 'Outro resultado de destaque aparecerá aqui.',
  'Most Recent Company': 'Empresa Mais Recente',
  'Most Recent Co.': 'Empresa Mais Recente',
  'Previous Company': 'Empresa Anterior',
  'Your Role': 'Seu Cargo',
  'Earlier Role': 'Cargo Anterior',
  '20XX – Present': '20XX – Atual',
  '20XX–Now': '20XX–Hoje',
  'Impact bullet with a metric will appear here.': 'Um marcador de impacto com métrica aparecerá aqui.',
  'Another impact bullet will appear here.': 'Outro marcador de impacto aparecerá aqui.',
  'Earlier accomplishment will appear here.': 'Uma realização anterior aparecerá aqui.',
  'Another earlier accomplishment will appear here.': 'Outra realização anterior aparecerá aqui.',
  'Your University': 'Sua Universidade',
  'Your Degree': 'Sua Graduação',
  'Your certifications appear here': 'Suas certificações aparecem aqui',
  'Your Headline': 'Seu Título',
  'A punchy one-liner about you appears here.': 'Uma frase de efeito sobre você aparece aqui.',
  'Your bio will appear here once you generate — tuned to how you want to be seen.':
    'Sua bio aparecerá aqui depois de gerar — ajustada a como você quer ser visto.',
  'A quantified win': 'Uma vitória quantificada',
  'Another standout result': 'Outro resultado de destaque',
  'What you did and the impact.': 'O que você fez e o impacto.',
  'A project': 'Um projeto',
  'What it was and why it mattered.': 'O que foi e por que importou.',
  'Your open canvas': 'Sua tela em branco',
  '“Based on a true story” designs a one-of-a-kind site, made for you.':
    '"Baseado em uma história real" cria um site único, feito para você.',
  '“Based on a true story” designs a one-of-a-kind site, made for you from the site you shared.':
    '"Baseado em uma história real" cria um site único, feito para você a partir do site que você compartilhou.',
  'Share a site you like or describe the vibe in the box, and we’ll design one from scratch.':
    'Compartilhe um site que você gosta ou descreva o estilo no campo, e criaremos um do zero.',
  'Designing from your reference:': 'Criando a partir da sua referência:',
  'Your facts': 'Seus fatos',
  'Its vibe': 'O estilo dele',
  'Hit generate': 'Clique em gerar',
  'Free until you land the job': 'Grátis até você conseguir a vaga',

  // Pay it forward — "I landed the job" flow
  'I landed the job': 'Consegui a vaga',
  'landed one of these? tell the coach': 'conseguiu uma dessas? conta pro coach',
  'The job': 'A vaga',
  'Make it official': 'Torne oficial',
  'Stop the presses': 'Parem as máquinas',
  'Which role did you land?': 'Qual vaga você conseguiu?',
  'Different company? Type it here': 'Outra empresa? Digite aqui',
  'Company name': 'Nome da empresa',
  'The role you landed': 'O cargo que você conseguiu',
  "That's the one": 'É essa!',
  'my next role': 'minha próxima vaga',
  'Paste the link to your LinkedIn announcement — the "I\'m happy to share…" post or your updated profile. If you told LinkedIn, that\'s good enough for us.':
    'Cole o link do seu anúncio no LinkedIn — o post "Feliz em compartilhar…" ou seu perfil atualizado. Se você contou pro LinkedIn, pra gente já vale.',
  'Verify': 'Verificar',
  'Announcement found —': 'Anúncio encontrado —',
  'Congratulations!': 'Parabéns!',
  'Continue': 'Continuar',
  "Everything here was free for you — analysis, prep, the dossier, the builders. Your donation funds the next person's search. Any amount; entirely optional.":
    'Tudo aqui foi grátis para você — análise, preparação, o dossiê, os geradores. Sua doação financia a busca da próxima pessoa. Qualquer valor; totalmente opcional.',
  'a coffee': 'um café',
  'most common': 'mais comum',
  'a full boost': 'um impulso completo',
  'you pick': 'você escolhe',
  'Donate ${n} & go to press': 'Doar ${n} e ir pra impressão',
  'not today — take me to press anyway': 'hoje não — me leva pra impressão assim mesmo',
  "stop the presses — you're in the next edition": 'parem as máquinas — você está na próxima edição',
  'The Career Chronicle': 'The Career Chronicle',
  '{monthYear} edition': 'edição de {monthYear}',
  '{name} lands {role} at {company}': '{name} consegue a vaga de {role} na {company}',
  'Reported {monthYear} · via CareerCoach · connect on LinkedIn': 'Registrado em {monthYear} · via CareerCoach · conecte no LinkedIn',
  '{company} — you just made the Hall of Fame': '{company} — você acabou de entrar para o Hall da Fama',
  'Read the Chronicle': 'Ler o Chronicle',
  'A CareerCoach member': 'Um membro do CareerCoach',
  'Your headline gets pinned to The Landing Zone — the public wall everyone sees.':
    'Sua manchete vai fixada no The Landing Zone — o mural público que todos veem.',
  'Your name, as it’ll appear on the board': 'Seu nome, como vai aparecer no mural',
  'Leave a line for the next person (optional)': 'Deixe uma mensagem para a próxima pessoa (opcional)',
  'Daily report limit reached — try again tomorrow.': 'Limite diário de registros atingido — tente novamente amanhã.',

  // New Analysis — fetch rescue + paste fallback
  'This site blocks robots — sending in a real browser…': 'Este site bloqueia robôs — enviando um navegador de verdade…',
  'That page wouldn’t open for us — some job boards block all robots. Paste the job text below instead; that always works.':
    'Essa página não abriu para a gente — alguns sites de vagas bloqueiam todos os robôs. Cole o texto da vaga abaixo; isso sempre funciona.',
  'That page wouldn’t open for us — some sites block all robots. Paste your résumé text below instead; that always works.':
    'Essa página não abriu para a gente — alguns sites bloqueiam todos os robôs. Cole o texto do seu currículo abaixo; isso sempre funciona.',
  'Select everything on the job page, copy, and paste it here': 'Selecione tudo na página da vaga, copie e cole aqui',
  'Select everything on your résumé page, copy, and paste it here': 'Selecione tudo na página do seu currículo, copie e cole aqui',
  '{n} characters — {min} minimum': '{n} caracteres — mínimo de {min}',
  'Use this text': 'Usar este texto',
  'Pasted job description': 'Descrição da vaga colada',
  'Pasted résumé': 'Currículo colado',

  // The Post — the founder's launch note (LinkedIn card)
  'The Post': 'O Post',
  'from me, to you — the post that started it ✎': 'de mim, pra você — o post que começou tudo ✎',
  'Now': 'Agora',
  '…see more': '…ver mais',
  "Today I was supposed to pick up my 10-year crystal at Microsoft. I'd been looking forward to it for a long time. Instead, my role was cut in an AI-driven restructuring.":
    'Hoje eu deveria estar recebendo meu cristal de 10 anos na Microsoft. Fazia tempo que eu esperava por isso. Em vez disso, meu cargo foi cortado em uma reestruturação movida por IA.',
  'So I did what you do: rewrote the resume, signed up for LinkedIn Premium, networked hard, applied for dozens of jobs, breathed through the "after careful consideration" canned emails and AI-screening calls, prepped for interviews, sat by the phone waiting for callbacks.':
    'Então fiz o que se faz: reescrevi o currículo, assinei o LinkedIn Premium, fiz networking pesado, me candidatei a dezenas de vagas, respirei fundo a cada e-mail pronto de "após cuidadosa consideração" e às triagens por IA, me preparei para entrevistas, fiquei ao lado do telefone esperando o retorno.',
  'And somewhere in that grind, I started building the platform I wished I had from Day 1. One I could prep with on my own time, that cut through the overwhelm instead of adding to it. I leaned on it every day of my job search. It worked: after 100 days on the journey, I got the callback with the first job offer.':
    'E em algum ponto dessa maratona, comecei a construir a plataforma que eu queria ter tido desde o Dia 1. Uma com a qual eu pudesse me preparar no meu próprio ritmo, que cortasse a sobrecarga em vez de aumentá-la. Eu me apoiei nela todos os dias da minha busca. Funcionou: depois de 100 dias de jornada, recebi a ligação com a primeira oferta.',
  "But I kept thinking about everyone still out there on the journey. So today, on what would have been my 10-year work anniversary, I'm handing that coach to all of you.":
    'Mas eu não parava de pensar em todo mundo que ainda está na jornada. Então hoje, no que teria sido meu aniversário de 10 anos de empresa, estou entregando esse coach para todos vocês.',
  'Meet CareerCoach, the AI for Good:': 'Conheça o CareerCoach, a IA pro Bem:',
  '→ Choose your journey\n→ Score your resume\n→ Publish your website\n→ Get interview ready':
    '→ Escolha sua jornada\n→ Avalie seu currículo\n→ Publique seu site\n→ Prepare-se para a entrevista',
  'All free. Pay it forward for the next person in line when you land your job.':
    'Tudo grátis. Passe adiante para a próxima pessoa da fila quando você conseguir a sua vaga.',
  "It's live in Beta 👇": 'Está no ar em Beta 👇',
  'A special Obrigado to my good friend João Birk, who not only bootstrapped me into the world of Claude Code, but also awakened the SW engineer in me and refueled my calling to do good for others. And to my family – Anjelica, Alessia, and Flavia – who carried me through the tough rejection days. Everyone deserves a corner like that.':
    'Um Obrigado especial ao meu grande amigo João Birk, que não só me iniciou no mundo do Claude Code, como também despertou o engenheiro de software em mim e reabasteceu meu chamado de fazer o bem pelos outros. E à minha família – Anjelica, Alessia e Flavia – que me carregou nos dias duros de rejeição. Todo mundo merece um canto assim.',
  'And to you, whether it\'s Day 1 or Week 15: we know how much those hollow "good lucks" hurt. So instead I say: I\'m rooting for you! 🧡':
    'E para você, seja no Dia 1 ou na Semana 15: sabemos o quanto aqueles "boa sorte" vazios doem. Então, em vez disso, eu digo: estou torcendo por você! 🧡',
  'João Birk and 247 others': 'João Birk e 247 outros',
  '38 comments · 12 reposts': '38 comentários · 12 compartilhamentos',
  'Like': 'Gostei',
  'Comment': 'Comentar',
  'Repost': 'Compartilhar',
  'Send': 'Enviar',

  // The Landing Zone (cork board + lip)
  'The Landing Zone': 'The Landing Zone',
  'they landed the job — pin yours next ✎': 'eles conseguiram a vaga — fixe a sua em seguida ✎',
  'they landed — pin yours next ✎': 'eles conseguiram — fixe a sua ✎',
  'Peel open The Landing Zone': 'Descole e abra The Landing Zone',
  'This board': 'Este mural',
  'Hall of Fame': 'Hall da Fama',
  'The Archives': 'Os Arquivos',
  'landed & reported': 'conseguiu e registrou',
  'Connect': 'Conectar',
  'Close the board': 'Fechar o mural',
  'Every candidate tool is free — no limits, no paywall. When you get the offer, come back and donate to fund the next person’s search.':
    'Toda ferramenta para candidatos é grátis — sem limites, sem paywall. Quando receber a proposta, volte e doe para financiar a busca da próxima pessoa.',

  'Take a tour': 'Fazer um tour',
  'Switch to light mode': 'Mudar para o modo claro',
  'Switch to dark mode': 'Mudar para o modo escuro',
  'Switch to Portuguese': 'Mudar para português',
  'Switch to English': 'Mudar para inglês',

  // Genie menu (the Coach's Lamp) + mobile shell
  'Open menu': 'Abrir menu',
  'Menu': 'Menu',
  'New': 'Nova',
  'Interview': 'Entrevista',
  'Synced': 'Sincronizado',
  'Sign in to sync': 'Entrar para sincronizar',
  'Companion': 'Copiloto',
  'Companion on': 'Copiloto ativo',
  'Light mode': 'Modo claro',
  'Dark mode': 'Modo escuro',
  'English': 'English',
  'Português': 'Português',

  // Tour
  'Welcome to Career Coach': 'Bem-vindo ao Career Coach',
  'Your match Analysis, Interview Prep, Pro tools, and starting a New Analysis. Let me show you around.':
    'Sua Análise de compatibilidade, a Preparação para Entrevista, as ferramentas Pro e iniciar uma Nova Análise. Vou te mostrar como funciona.',
  'Your match score': 'Sua pontuação de compatibilidade',
  'An at-a-glance score of how well the candidate fits this role, based on every responsibility and qualification.':
    'Uma pontuação rápida de quão bem o candidato se encaixa na vaga, com base em cada responsabilidade e qualificação.',
  'Recruiter-ready snapshot': 'Resumo pronto para recrutadores',
  'A clear fit verdict, top strengths, and areas to address — easy to share with a candidate or hiring team.':
    'Um veredito claro de compatibilidade — fácil de compartilhar com o candidato ou o time de contratação.',
  'Drill into the detail': 'Explore os detalhes',
  'Filter by responsibilities, required vs preferred quals, or score.':
    'Filtre por responsabilidades, qualificações obrigatórias ou desejáveis, ou por nota.',
  'Work each post-it card': 'Trabalhe cada cartão',
  'Every requirement is a card. Adjust your own match score with the dots, see the exact resume evidence backing each one, and jot notes to prep — everything saves automatically. Tap a card to expand full detail and interview talking points.':
    'Cada requisito é um cartão. Ajuste sua própria nota com os pontinhos, veja a evidência exata do currículo que sustenta cada um e anote lembretes — tudo é salvo automaticamente. Toque no cartão para ver o detalhe completo e os pontos para a entrevista.',
  'Smart questions to ask': 'Perguntas inteligentes para fazer',
  'Tailored questions to ask your interviewer. Pin your favorites as cue cards for the actual call.':
    'Perguntas sob medida para fazer ao entrevistador. Fixe as favoritas como cartões de apoio para o dia da entrevista.',
  'Practice live': 'Pratique ao vivo',
  'Interview Mode puts you on camera with AI interviewers who ask questions out loud — answer by voice, just like the real thing.':
    'O Modo Entrevista coloca você na câmera com entrevistadores de IA que fazem perguntas em voz alta — responda falando, como em uma entrevista real.',
  'The questions coming your way': 'As perguntas que vêm por aí',
  '“Are you ready for this?” flips the table: the questions they’ll likely ask YOU, one card at a time — tap to see your best angle on the back.':
    '"Preparado para essa?" vira o jogo: as perguntas que provavelmente farão a VOCÊ, um cartão de cada vez — toque para ver seu melhor ângulo no verso.',
  'Close your gaps': 'Feche suas lacunas',
  'Upskilling turns your weaker matches into a focus board — swipe across severity tiers and build a plan to get role-ready.':
    'O Upskilling transforma seus pontos fracos em um painel de foco — navegue pelos níveis de severidade e monte um plano para ficar pronto para a vaga.',
  'Your Special Delivery dossier': 'Seu dossiê "Entrega Especial"',
  'The Prep Package: add who you’re meeting and get a tailored game plan you can review right before the call.':
    'O Pacote de Preparação: adicione com quem você vai falar e receba um plano de jogo sob medida para revisar antes da conversa.',
  'Build your résumé & website': 'Construa seu currículo e site',
  'The Builder writes an ATS-ready résumé (pick layout, color, and tailoring) and a personal website from the same material. Everything you build lands in your saved résumés.':
    'O Construtor escreve um currículo pronto para ATS (escolha layout, cor e personalização) e um site pessoal a partir do mesmo material. Tudo o que você constrói fica nos seus currículos salvos.',
  'Analyze your own': 'Analise a sua própria',
  'When you are ready, paste a job description and your resume here to generate your own analysis.':
    'Quando estiver pronto, cole uma descrição de vaga e seu currículo aqui para gerar sua própria análise.',
  'Back': 'Voltar',
  'Next': 'Próximo',
  'Done': 'Concluir',
  'Skip tour': 'Pular tour',

  // Sample banner
  'Sample': 'Exemplo',
  "You're viewing a sample analysis so you can explore everything.": 'Você está vendo uma análise de exemplo para poder explorar tudo.',
  "When you're ready, run one on your own job + resume.": 'Quando estiver pronto, faça uma com sua própria vaga + currículo.',
  'New Analysis': 'Nova Análise',
  'Dismiss sample notice': 'Dispensar aviso de exemplo',

  // Analysis view — filters & summary
  'All': 'Todos',
  'Responsibilities': 'Responsabilidades',
  'Required': 'Obrigatórias',
  'Preferred': 'Desejáveis',
  'All Scores': 'Todas as Notas',
  'Exceptional': 'Excepcional',
  'Strong': 'Forte',
  'Partial': 'Parcial',
  'Gaps': 'Lacunas',
  'Search...': 'Buscar...',
  'items': 'itens',
  'No items match your filters.': 'Nenhum item corresponde aos seus filtros.',
  'Exceptional fit': 'Compatibilidade excepcional',
  'Strong fit': 'Forte compatibilidade',
  'Partial fit': 'Compatibilidade parcial',
  'Limited fit': 'Compatibilidade limitada',
  'Candidate:': 'Candidato:',
  'Analyzed': 'Analisado em',
  'match': 'compatível',
  'Required Quals': 'Qualif. Obrigatórias',
  'Preferred Quals': 'Qualif. Desejáveis',

  // Score labels
  'Limited': 'Limitada',
  'Gap': 'Lacuna',

  // Assessment card
  'Responsibility': 'Responsabilidade',
  'From your resume': 'Do seu currículo',
  '+{n} more — tap to expand': '+{n} mais — toque para expandir',
  'your notes': 'suas anotações',
  'jot down your thoughts, examples, reminders...': 'anote pensamentos, exemplos, lembretes...',
  'saved': 'salvo',
  'save': 'salvar',
  'reset': 'redefinir',
  'Set score to {n}': 'Definir nota como {n}',
  'From your resume — full detail': 'Do seu currículo — detalhe completo',
  'interview talking points': 'pontos para a entrevista',
  'copy': 'copiar',
  'copied': 'copiado',

  // New Analysis
  'New Job Analysis': 'Nova Análise de Vaga',
  'Provide the job description and resume — paste text, upload a PDF, or fetch from a URL.':
    'Forneça a descrição da vaga e o currículo — cole o texto, envie um PDF ou busque por uma URL.',
  'Using your Claude Code session — no API key needed': 'Usando sua sessão do Claude Code — sem chave de API',
  'Your API key is set': 'Sua chave de API está configurada',
  'Unlimited analyses · sent only to Anthropic': 'Análises ilimitadas · enviado apenas à Anthropic',
  'change': 'alterar',
  'Free tier': 'Plano gratuito',
  '{n} of {limit} left today': '{n} de {limit} restantes hoje',
  'Run up to {n} analyses a day for free.': 'Faça até {n} análises por dia gratuitamente.',
  'Use your own API key for unlimited': 'Use sua própria chave de API para uso ilimitado',
  'Free to try': 'Grátis para testar',
  'Running on our shared AI — no setup needed.': 'Rodando na nossa IA compartilhada — sem configuração.',
  'Use your own API key & model': 'Use sua própria chave e modelo',
  '(optional)': '(opcional)',
  'Stored locally — sent only to Anthropic.': 'Armazenada localmente — enviada apenas à Anthropic.',
  'Leave blank to use the free tier.': 'Deixe em branco para usar o plano gratuito.',
  'Candidate Name': 'Nome do Candidato',
  'e.g. Jane Smith': 'ex.: João Silva',
  'Job Description': 'Descrição da Vaga',
  'Resume': 'Currículo',
  'Upload PDF': 'Enviar PDF',
  'From URL': 'De uma URL',

  // New Analysis modal + storytelling loader
  'Fetch': 'Buscar',
  'Captured': 'Capturado',
  'That link returned very little text (only {n} characters) — the page is likely JavaScript-rendered or behind a login. Open it and save it as a PDF, then upload that instead.':
    'Esse link retornou pouquíssimo texto (apenas {n} caracteres) — a página provavelmente é renderizada via JavaScript ou exige login. Abra-a e salve como PDF, depois envie esse arquivo.',
  'That PDF had very little readable text (only {n} characters) — it may be a scanned image. Try a text-based PDF.':
    'Esse PDF tinha pouquíssimo texto legível (apenas {n} caracteres) — pode ser uma imagem digitalizada. Use um PDF baseado em texto.',
  'Job description': 'Descrição da vaga',
  'Choose a résumé': 'Escolha um currículo',
  'Run analysis': 'Rodar análise',
  'add a job description and a résumé to begin': 'adicione uma descrição de vaga e um currículo para começar',
  'Reading the job description…': 'Lendo a descrição da vaga…',
  'Pulling out responsibilities, must-haves, and nice-to-haves.': 'Extraindo responsabilidades, requisitos e diferenciais.',
  'Matching your experience…': 'Comparando sua experiência…',
  'Lining your résumé up against every requirement.': 'Alinhando seu currículo com cada requisito.',
  'Scoring the fit…': 'Calculando a compatibilidade…',
  'Where you shine, where to prepare.': 'Onde você brilha, onde se preparar.',
  'Pinning it to the board…': 'Fixando no quadro…',
  'Laying out your post-it match cards.': 'Organizando seus cartões de compatibilidade.',
  'Your analysis is ready': 'Sua análise está pronta',
  'Opening your match board…': 'Abrindo seu quadro de compatibilidade…',
  'Hang tight — a thorough match can take up to a minute.': 'Aguarde — uma análise detalhada pode levar até um minuto.',
  'Something went wrong — please try again.': 'Algo deu errado — tente novamente.',
  'Résumé': 'Currículo',

  // Analysis → Interview Prep handoff
  // Recruiter workspace
  'candidates': 'candidatos',
  'Candidate': 'Candidato',
  'Match': 'Compatibilidade',
  'Status': 'Status',
  'Interview kit': 'Kit de entrevista',
  'Work as': 'Atuar como',
  'Back to journey select': 'Voltar à seleção de jornada',
  'Top match': 'Melhor compatível',
  'Strong': 'Forte',
  'Maybe': 'Talvez',
  'Stretch': 'Desafio',
  'No roles yet': 'Nenhuma vaga ainda',
  'Add a candidate analysis to start building your pipeline.': 'Adicione uma análise de candidato para começar a montar seu pipeline.',
  'Untitled role': 'Vaga sem título',

  // Sign in to sync
  'Sync across devices': 'Sincronize entre dispositivos',
  'Sign in to keep your analyses, résumés, and prep in sync everywhere. Free — no API key needed.':
    'Entre para manter suas análises, currículos e preparação em sincronia em todos os lugares. Grátis — sem necessidade de chave de API.',
  'Continue with Google': 'Continuar com o Google',
  'Continue with Apple': 'Continuar com a Apple',
  'Soon': 'Em breve',
  'Coming soon': 'Em breve',
  'By continuing you agree to the Terms and Privacy Policy.': 'Ao continuar, você concorda com os Termos e a Política de Privacidade.',
  'Sync isn’t configured in this environment.': 'A sincronização não está configurada neste ambiente.',
  'You’re all synced': 'Tudo sincronizado',
  'Your analyses, résumés, and prep sync across devices': 'Suas análises, currículos e preparação sincronizam entre dispositivos',

  'Prep for this interview': 'Preparar para esta entrevista',
  'strong fit — now get ready to win it': 'ótima compatibilidade — agora prepare-se para conquistá-la',
  'solid fit — let’s get you interview-ready': 'boa compatibilidade — vamos te deixar pronto para a entrevista',
  'close the gaps, then prep to impress': 'feche as lacunas e prepare-se para impressionar',
  'Clear text': 'Limpar texto',
  'empty': 'vazio',
  'Both fields are required — provide a job description and a resume.':
    'Ambos os campos são obrigatórios — forneça uma descrição de vaga e um currículo.',
  '✦ Generate Analysis': '✦ Gerar Análise',
  '~30–60 seconds · uses Claude Sonnet': '~30–60 segundos · usa o Claude Sonnet',
  'Sending to Claude for analysis…': 'Enviando ao Claude para análise…',
  'Analyzing via Claude Code session…': 'Analisando via sessão do Claude Code…',
  'Parsing results…': 'Processando resultados…',
  'Note: URL fetching works best on public job postings. Pages behind a login wall may return limited content — use PDF upload or paste for those.':
    'Obs.: a busca por URL funciona melhor em vagas públicas. Páginas atrás de login podem retornar conteúdo limitado — nesses casos, envie um PDF ou cole o texto.',
  'Paste the full job description — title, responsibilities, qualifications…\nOr use the buttons above to upload a PDF or fetch from a URL (e.g. a careers page link).':
    'Cole a descrição completa da vaga — título, responsabilidades, qualificações…\nOu use os botões acima para enviar um PDF ou buscar por uma URL (ex.: link da página de carreiras).',
  'Paste your resume text — work history, skills, certifications, achievements…\nOr upload your resume PDF using the button above.':
    'Cole o texto do seu currículo — experiência, habilidades, certificações, conquistas…\nOu envie o PDF do seu currículo usando o botão acima.',

  // Interview Prep
  'at': 'em',
  'API key set · unlimited': 'Chave de API configurada · ilimitado',
  '✦ Free tier active': '✦ Plano gratuito ativo',
  'use own key': 'usar chave própria',
  'Anthropic API key': 'Chave de API Anthropic',
  'Live Interview Mode': 'Entrevista ao Vivo',
  'Question Cue Cards': 'Cartões de Perguntas',
  'Quick Start': 'Início Rápido',
  'New Session': 'Nova Sessão',
  'Questions for the Interviewer': 'Perguntas para o Entrevistador',
  'Strength': 'Ponto forte',
  'Growth': 'Evolução',
  'Pinned Question Cue Cards': 'Cartões de Perguntas Fixados',
  'The questions you flagged to ask — color-coded to your match: strengths, growth areas, and gaps.': 'As perguntas que você marcou para fazer — com as cores da sua compatibilidade: pontos fortes, evolução e lacunas.',
  'Regenerate': 'Regenerar',
  'why ask this': 'por que perguntar isso',
  'Copy': 'Copiar',
  'Copied': 'Copiado',
  'Refine with coach': 'Refinar com o coach',
  'Generate questions': 'Gerar perguntas',
  'No questions yet.': 'Nenhuma pergunta ainda.',
  'Or run a mock interview': 'Ou faça uma entrevista simulada',
  'The coach has full context of the job description and your resume. Pick a starter or type below.':
    'O coach tem todo o contexto da vaga e do seu currículo. Escolha um atalho ou digite abaixo.',
  'Type your answer or question... (Enter to send, Shift+Enter for new line)':
    'Digite sua resposta ou pergunta... (Enter para enviar, Shift+Enter para nova linha)',
  '🎙 Listening… speak your answer, then press send.': '🎙 Ouvindo… fale sua resposta e depois pressione enviar.',
  'Tip: use the mic to dictate, or try Live Interview Mode for a realistic, on-camera practice run.':
    'Dica: use o microfone para ditar, ou experimente a Entrevista ao Vivo para um treino realista na câmera.',
  'Generating questions…': 'Gerando perguntas…',
  'Dictate your answer': 'Ditar sua resposta',
  'Stop dictation': 'Parar ditado',
  // Starter prompts (labels)
  'Full Mock Interview': 'Entrevista simulada',
  'Try again': 'Tentar novamente',
  'The AI response came back incomplete — please try again.': 'A resposta da IA veio incompleta — tente novamente.',
  'Tell Me About Yourself': 'Fale Sobre Você',
  'Why This Role?': 'Por Que Esta Vaga?',
  'Behavioral (STAR)': 'Comportamental (STAR)',
  'Play to My Strengths': 'Usar Meus Pontos Fortes',
  'Address a Gap': 'Lidar com uma Lacuna',
  'Leadership & Influence': 'Liderança e Influência',
  'Salary & Closing': 'Salário e Encerramento',

  // Interview Mode
  'Hiring Manager': 'Gerente de Contratação',
  'Team Lead': 'Líder de Equipe',
  'Panel Interviewer': 'Entrevistador',
  'End interview': 'Encerrar entrevista',
  'Voice playback speed': 'Velocidade da voz',
  'Mute voice — read captions instead': 'Silenciar a voz — leia as legendas',
  'Unmute voice': 'Ativar a voz',
  'Stop the voice and answer now': 'Parar a voz e responder agora',
  'Answer now': 'Responder agora',
  "Your panel is ready. When you click": 'Sua banca está pronta. Quando você clicar em',
  ", they'll ask questions out loud — answer by speaking, just like a real interview.":
    ', eles farão perguntas em voz alta — responda falando, como em uma entrevista real.',
  'is thinking…': 'está pensando…',
  'Speak your answer… (or type here)': 'Fale sua resposta… (ou digite aqui)',
  'Type your answer…': 'Digite sua resposta…',
  'Camera/mic unavailable — you can still practice with on-screen text.':
    'Câmera/microfone indisponíveis — você ainda pode praticar com o texto na tela.',
  'Start Interview': 'Iniciar Entrevista',
  'Turn camera off': 'Desligar câmera',
  'Turn camera on': 'Ligar câmera',
  'Pause mic': 'Pausar microfone',
  'Resume mic': 'Retomar microfone',
  'Repeat question': 'Repetir pergunta',
  'Send answer': 'Enviar resposta',
  'Skip / next question': 'Pular / próxima pergunta',
  'Start': 'Iniciar',
  'Live Interview': 'Entrevista ao Vivo',
  'live': 'ao vivo',

  // New Analysis — input helpers & statuses
  'Upload a PDF file': 'Enviar um arquivo PDF',
  'Fetch from a URL': 'Buscar de uma URL',
  'Reading {file}…': 'Lendo {file}…',
  'No readable text found — the PDF may be a scanned image.': 'Nenhum texto legível encontrado — o PDF pode ser uma imagem digitalizada.',
  '✓ Extracted from PDF ({pages} pages, {chars} chars)': '✓ Extraído do PDF ({pages} páginas, {chars} caracteres)',
  '✓ Fetched from URL ({chars} chars)': '✓ Obtido da URL ({chars} caracteres)',
  'chars': 'caracteres',
  'Add your own Anthropic key below for unlimited analyses.': 'Adicione sua própria chave Anthropic abaixo para análises ilimitadas.',
  'Anthropic API Key': 'Chave de API Anthropic',

  // Question categories (must keep the displayed label readable; enum values stay English internally)
  'Success & Impact': 'Sucesso e Impacto',
  'Role & Environment': 'Função e Ambiente',
  'Team & Culture': 'Time e Cultura',
  'Role-Specific': 'Específicas da Vaga',

  // Interviewer-questions carousel & cue cards
  'use ← → to browse': 'use ← → para navegar',
  'Preparing questions tailored to this role…': 'Preparando perguntas personalizadas para esta vaga…',
  'Add your API key in the sidebar to generate questions.': 'Adicione sua chave de API na barra lateral para gerar perguntas.',
  'Try again': 'Tentar novamente',
  'Pinned': 'Fixadas',
  'Close cue cards': 'Fechar cartões',
  'Close (Esc)': 'Fechar (Esc)',
  'No pinned questions yet. Tap the pin on any cue card to save your favorites here for quick reference during the interview.':
    'Nenhuma pergunta fixada ainda. Toque no alfinete em qualquer cartão para salvar suas favoritas aqui e consultá-las rapidamente durante a entrevista.',

  // Settings / accounts / providers
  'Settings': 'Configurações',
  'Close': 'Fechar',
  'AI Provider': 'Provedor de IA',
  'Model': 'Modelo',
  'A key is active for {provider}.': 'Uma chave está ativa para {provider}.',
  'No key yet — add one below, or use the free trial.': 'Nenhuma chave ainda — adicione uma abaixo ou use o teste gratuito.',
  'Unlock your saved key': 'Desbloqueie sua chave salva',
  'Passphrase': 'Senha',
  'Unlock': 'Desbloquear',
  '{provider} API key': 'Chave de API {provider}',
  'Get a key': 'Obter uma chave',
  'Save encrypted to your account so it syncs across devices.': 'Salve criptografada na sua conta para sincronizar entre dispositivos.',
  'Passphrase (you alone know this)': 'Senha (só você sabe)',
  'Save to my account (encrypted)': 'Salvar na minha conta (criptografada)',
  'Or just use it on this device': 'Ou usar apenas neste dispositivo',
  'Save on this device': 'Salvar neste dispositivo',
  'Sign in with Google to sync across devices': 'Entrar com o Google para sincronizar entre dispositivos',
  'Your key is encrypted in your browser with your passphrase before it is saved — we only ever store unreadable ciphertext. There is no recovery: forget the passphrase and you re-enter the key.':
    'Sua chave é criptografada no seu navegador com sua senha antes de ser salva — só armazenamos texto cifrado ilegível. Não há recuperação: se esquecer a senha, você reinsere a chave.',
  'Sign out': 'Sair',
  'Enter your key and a passphrase (min 6 characters).': 'Insira sua chave e uma senha (mín. 6 caracteres).',
  'Saved to your account and unlocked on this device.': 'Salva na sua conta e desbloqueada neste dispositivo.',
  'Saved on this device.': 'Salva neste dispositivo.',
  'Unlocked on this device.': 'Desbloqueada neste dispositivo.',
  'Wrong passphrase — try again.': 'Senha incorreta — tente novamente.',
  'Sending for analysis…': 'Enviando para análise…',
  'Add your own API key in Settings for unlimited analyses.': 'Adicione sua própria chave de API em Configurações para análises ilimitadas.',
  'Using {provider} · your key': 'Usando {provider} · sua chave',
  'Unlimited · sent only to your provider': 'Ilimitado · enviado apenas ao seu provedor',
  'Add your API key': 'Adicione sua chave de API',
  'Choose a provider and add your key in Settings to run analyses.': 'Escolha um provedor e adicione sua chave em Configurações para fazer análises.',
  'Tap to change provider or key': 'Toque para mudar o provedor ou a chave',

  // Résumé builder (Pro)
  'ATS Résumé Builder': 'Gerador de Currículo ATS',
  'Tailors a résumé to': 'Personaliza um currículo para',
  'Source résumé': 'Currículo base',
  'Paste your résumé, or upload up to 3 files below.': 'Cole seu currículo ou envie até 3 arquivos abaixo.',
  'Could not read {file}.': 'Não foi possível ler {file}.',
  'LinkedIn URL': 'URL do LinkedIn',
  'LinkedIn or personal website URL': 'URL do LinkedIn ou do site pessoal',
  'View job description': 'Ver descrição da vaga',
  'Reopen the job description you provided': 'Reabrir a descrição da vaga que você enviou',
  'Starting Block': 'Ponto de Partida',
  'Source & links for your résumé': 'Fonte e links do seu currículo',
  'Tailoring': 'Personalização',
  'Tailor to this role': 'Personalizar para esta vaga',
  'General': 'Geral',
  'Tailored to': 'Personalizado para',
  'mirrors the job’s keywords and leads with the most relevant experience.': 'espelha as palavras-chave da vaga e prioriza a experiência mais relevante.',
  'A strong all-purpose résumé, not aimed at any one posting.': 'Um currículo forte e versátil, não voltado a nenhuma vaga específica.',

  // Companion Mode
  'Want a guide along the way?': 'Quer um guia pelo caminho?',
  'Companion Mode rides along and points out what to do on each screen — your first full job-prep run, step by step. Turn it off any time from the header.': 'O Modo Companheiro acompanha você e mostra o que fazer em cada tela — sua primeira preparação completa, passo a passo. Desligue quando quiser pelo cabeçalho.',
  'Maybe later': 'Talvez depois',
  'Turn on Companion Mode': 'Ativar Modo Companheiro',
  'Companion Mode on — click to turn off': 'Modo Companheiro ativado — clique para desativar',
  'Reading your match': 'Entendendo seu match',
  'The gauge is your overall fit. Work each post-it card: adjust the score dots, open a card for resume evidence and talking points, and jot notes — it all saves.': 'O medidor mostra seu encaixe geral. Trabalhe cada cartão: ajuste os pontos de pontuação, abra um cartão para ver as evidências do currículo e os pontos de discussão, e faça anotações — tudo é salvo.',
  'Then head to Interview Prep →': 'Depois vá para a Preparação para Entrevista →',
  'Prep like the real thing': 'Prepare-se como no dia real',
  'Pin the smartest questions as cue cards, flip through “Are you ready for this?” to drill the questions coming your way, build your Prep Package dossier, then practice live on camera in Interview Mode.':
    'Fixe as melhores perguntas como cartões, passe pelo "Preparado para essa?" para treinar as perguntas que vêm por aí, monte seu dossiê do Pacote de Preparação e pratique ao vivo na câmera no Modo Entrevista.',
  'Try a live mock interview': 'Faça uma simulação de entrevista ao vivo',
  'Start in the Starting Block: upload your best résumé or pick a saved one, add your LinkedIn or personal site. Choose a layout, color, and whether to tailor to this role, then Generate. The Website Builder on the left turns the same story into a personal site.':
    'Comece pelo Ponto de Partida: envie seu melhor currículo ou escolha um salvo, adicione seu LinkedIn ou site pessoal. Escolha layout, cor e se quer personalizar para esta vaga, e depois clique em Gerar. O Construtor de Site à esquerda transforma a mesma história em um site pessoal.',
  'Generate, review, download': 'Gere, revise, baixe',
  'Dismiss tip': 'Dispensar dica',

  // Website builder — bespoke / reference / publish
  'Based on a true story': 'Baseado em fatos reais',
  'A custom design from a site or idea you like': 'Um design sob medida a partir de um site ou ideia que você gosta',
  'Reference site or idea': 'Site ou ideia de referência',
  'A site you like, or describe the vibe…': 'Um site que você gosta, ou descreva o estilo…',
  'Paste a URL we’ll read, or just describe the look — your facts, its vibe. Leave blank for a fresh design.': 'Cole uma URL que vamos ler, ou apenas descreva o visual — seus dados, o estilo dele. Deixe em branco para um design novo.',
  'Customize & publish {name}.netlify.app for free': 'Personalize e publique {name}.netlify.app de graça',
  'Layout': 'Modelo',
  'Designed': 'Estilizado',
  'ATS-clean': 'ATS-limpo',
  'Length': 'Tamanho',
  '1 page': '1 página',
  '2 pages': '2 páginas',
  'Background color': 'Cor de fundo',
  'Photo': 'Foto',
  'No photo': 'Sem foto',
  'Photo added': 'Foto adicionada',
  'Add photo': 'Adicionar foto',
  'Add a résumé to use as the basis (paste or upload).': 'Adicione um currículo como base (cole ou envie).',
  'Add your own API key in Settings for unlimited.': 'Adicione sua própria chave de API em Configurações para uso ilimitado.',
  'Writing your résumé…': 'Escrevendo seu currículo…',
  'Generate résumé': 'Gerar currículo',
  'Preview': 'Pré-visualização',
  'Download PDF': 'Baixar PDF',
  'Choose your options and generate — your tailored résumé preview appears here, ready to download as a selectable-text PDF.':
    'Escolha suas opções e gere — a prévia do seu currículo personalizado aparece aqui, pronta para baixar como PDF com texto selecionável.',
  'Add your API key in Settings': 'Adicione sua chave de API em Configurações',
  'Allow pop-ups to download the PDF.': 'Permita pop-ups para baixar o PDF.',
  'Resume Builder': 'Gerador de Currículo',
  'Using this analysis': 'Usando esta análise',
  'Using uploaded résumé': 'Usando o currículo enviado',
  'Pick another analysis from the menu at the top, or upload a résumé to use as the basis instead.':
    'Escolha outra análise no menu acima, ou envie um currículo para usar como base.',
  'Upload résumé': 'Enviar currículo',
  'clear': 'limpar',
  'Draft preview — generate to create your résumé': 'Prévia de rascunho — gere para criar seu currículo',

  // Cross-device sync (Pro)
  'Synced to your account — your analyses follow you everywhere.': 'Sincronizado na sua conta — suas análises te acompanham em qualquer lugar.',
  'Sign in to sync your analyses across every device — free.': 'Entre para sincronizar suas análises em todos os dispositivos — grátis.',
  'Sign in': 'Entrar',
  'Synced to your account': 'Sincronizado na sua conta',
  'Sign in to sync across devices': 'Entre para sincronizar entre dispositivos',

  // Regenerate cue cards — keep-pins confirm
  'Keep your pinned cards?': 'Manter seus cartões fixados?',
  'Regenerating writes a fresh set of questions. You have': 'Gerar novamente cria um novo conjunto de perguntas. Você tem',
  'pinned card on your board — keep it, or replace everything?': 'cartão fixado no seu quadro — mantê-lo ou substituir tudo?',
  'pinned cards on your board — keep them, or replace everything?': 'cartões fixados no seu quadro — mantê-los ou substituir tudo?',
  'Keep pinned cards': 'Manter cartões fixados',
  'Replace all': 'Substituir tudo',

  // Job posting link
  'Open the original job posting': 'Abrir a vaga original',
  'View posting': 'Ver vaga',
  'Client:': 'Cliente:',
  'Profile': 'Perfil',

  // Interview Prep Package
  'Prep Package': 'Pacote de Preparação',
  'Add who you’re meeting and get a tailored game plan.':
    'Adicione com quem você vai falar e receba um plano sob medida.',
  'Special Delivery': 'Entrega Especial',
  'Who are you interviewing with?': 'Com quem você vai entrevistar?',
  'Paste each person’s LinkedIn URL and tag their role. We read the name from the link — we can’t open LinkedIn itself, so add a note if you want it sharper.':
    'Cole o LinkedIn de cada pessoa e marque o papel dela. Lemos o nome pelo link — não conseguimos abrir o LinkedIn em si, então adicione uma nota para deixar mais preciso.',
  'Add interviewer': 'Adicionar entrevistador',
  'Add end client': 'Adicionar cliente final',
  'Add referral': 'Adicionar indicação',
  'Interview Dossier': 'Dossiê da Entrevista',
  'Open LinkedIn': 'Abrir LinkedIn',
  'Open website': 'Abrir site',
  'Who could open a door for you? (optional)': 'Quem poderia abrir uma porta para você? (opcional)',
  'Add the LinkedIn page of anyone in your network connected to this role or company. We’ll remind you who to ask for a warm intro, inside intel, or a referral.':
    'Adicione o LinkedIn de qualquer pessoa da sua rede ligada a esta vaga ou empresa. Vamos lembrar a quem pedir uma apresentação, informações internas ou uma indicação.',
  'Where would you be deployed? (optional)': 'Onde você seria alocado? (opcional)',
  'Placed or contracted by a firm to work at a client? Add the client’s website so the package covers that company, its industry, and how to work in that space.':
    'Alocado ou contratado por uma empresa para trabalhar em um cliente? Adicione o site do cliente para o pacote cobrir essa empresa, o setor dela e como atuar nesse espaço.',
  'Notes (optional)': 'Notas (opcional)',
  'Anything you know — their background, mutual context, what the day looks like…':
    'Tudo que você souber — histórico, contexto em comum, como será o dia…',
  'Generate prep package': 'Gerar pacote de preparação',
  'Regenerate package': 'Gerar pacote novamente',
  'Assembling your package…': 'Montando seu pacote…',
  'A compact, printable dossier — role, company, and your panel. Usually under a minute.':
    'Um dossiê compacto e imprimível — vaga, empresa e sua banca. Normalmente em menos de um minuto.',
  'Continuing the package…': 'Continuando o pacote…',
  'Add your API key in the sidebar to generate your package.':
    'Adicione sua chave de API na barra lateral para gerar seu pacote.',
  'Download .md': 'Baixar .md',
  'Print': 'Imprimir',
  'Edit / regenerate': 'Editar / gerar de novo',
  'Recruiter': 'Recrutador(a)',
  'Skip-level / Bar Raiser': 'Skip-level / Bar Raiser',
  'Other': 'Outro',
  'Open': 'Abrir',
  'Remove': 'Remover',

  // Upskilling / Growth Opportunity
  'Upskilling': 'Capacitação',
  'Upskilling Plan': 'Plano de Capacitação',
  'Growth Opportunity': 'Oportunidade de Crescimento',
  'Job Match': 'Job Match',
  'your coach': 'seu coach',
  'What we’re working on': 'No que vamos trabalhar',
  'Mapping out your plan…': 'Montando seu plano…',
  'Sign in or use the free tier to generate your plan.': 'Entre ou use o plano gratuito para gerar seu plano.',

  // Upskilling / Growth — focus board
  'Where to spend your time': 'Onde investir seu tempo',
  'A stretch worth making.': 'Um desafio que vale a pena.',
  'Your way in.': 'Seu caminho de entrada.',
  'You’re close. A few areas stand between you and this role — pick one and start closing the distance.':
    'Você está perto. Algumas áreas separam você desta vaga — escolha uma e comece a diminuir a distância.',
  'Every strong hire grew into the job. Here’s where to put your energy — one area at a time, on your own clock.':
    'Toda boa contratação cresceu para o cargo. É aqui que vale colocar sua energia — uma área de cada vez, no seu tempo.',
  'Nothing left to close here.': 'Nada a fechar por aqui.',
  'You’re ready — spend your prep telling your strongest stories.':
    'Você está pronto — use o preparo para contar suas melhores histórias.',
  'Where you stand': 'Onde você está',
  'Already there.': 'Você já chegou.',
  'Your score puts you in expert territory — the work now is telling the story, not closing gaps.':
    'Sua pontuação te coloca em território de especialista — o trabalho agora é contar a história, não fechar lacunas.',
  'At {score}% match, you’re already where this role needs you to be — spend your prep telling your strongest stories.':
    'Com {score}% de compatibilidade, você já está onde esta vaga precisa — use o preparo para contar suas melhores histórias.',
  'Bigger = more ground to cover.': 'Maior = mais terreno a cobrir.',
  'Tap any area for a plan you can do on your own time.': 'Toque em qualquer área para um plano que você faz no seu tempo.',
  'Focus tiers': 'Níveis de foco',
  'Bigger = more central to the role.': 'Maior = mais central para a vaga.',
  'Tap any area for a self-paced plan.': 'Toque em qualquer área para um plano no seu ritmo.',
  'Swipe or use ← → between tiers': 'Deslize ou use ← → entre os níveis',

  // "Are you ready for this?" — the Hot Seat (questions to answer)
  'Are you ready for this?': 'Tá preparado pra essa?',
  'Questions to walk in ready to answer': 'Perguntas para você chegar pronto a responder',
  'Questions to rehearse': 'Perguntas para ensaiar',
  'The questions you flagged to answer — with the angle to take when they come up.': 'As perguntas que você marcou para responder — com a abordagem certa quando elas surgirem.',
  'Your angle': 'Sua abordagem',
  'About you': 'Sobre você',
  'Behavioral': 'Comportamental',
  'Role & skills': 'Função & habilidades',
  'Motivation & fit': 'Motivação & fit',
  'Curveball': 'Pegadinha',
  'No pinned questions yet. Pin the ones you want to drill and they’ll wait for you here — and in your Prep Package.': 'Nenhuma pergunta fixada ainda. Fixe as que você quer treinar e elas ficam aqui — e no seu Prep Package.',
  'Lining up the questions they’ll throw at you…': 'Preparando as perguntas que vão te fazer…',
  'Tap for your angle': 'Toque para ver sua abordagem',
  'Flip for your angle': 'Vire para ver sua abordagem',
  'Flip back': 'Virar de volta',
  'Pin to drill': 'Fixar para treinar',
  'Really asking': 'O que querem saber',
  '← → to move · space to flip': '← → para navegar · espaço para virar',
  'Question': 'Pergunta',
  'watching': 'observando',
  'Open a self-paced plan for this area': 'Abrir um plano no seu ritmo para esta área',
  'All focus areas': 'Todas as áreas de foco',
  'Foundational': 'Fundamental',
  'Developing': 'Em desenvolvimento',
  'Almost there': 'Quase lá',
  'Putting together your plan…': 'Montando seu plano…',
  'Expert': 'Especialista',
  'You’re an expert match for this role — no upskilling needed.':
    'Você é um match especialista para esta vaga — não precisa de capacitação.',
  'You already bring a lot to this role — it’s a stretch worth pursuing. Here’s how to close the remaining gaps and frame your experience with confidence.':
    'Você já traz muito para esta vaga — é um desafio que vale a pena. Veja como fechar as lacunas restantes e apresentar sua experiência com confiança.',
  'This is a role to grow into. Here’s a focused, achievable path to build the missing skills and get role-ready.':
    'Esta é uma vaga para crescer com o tempo. Aqui está um caminho focado e viável para desenvolver as habilidades que faltam e ficar pronto para a vaga.',
  'Focus areas': 'Áreas de foco',
  'Add your API key in the sidebar to generate your plan.':
    'Adicione sua chave de API na barra lateral para gerar seu plano.',
  'Open Settings': 'Abrir Configurações',
  'Building your plan…': 'Montando seu plano…',
  'This is a growth opportunity — see how to grow into the role':
    'Esta é uma oportunidade de crescimento — veja como crescer para a vaga',
  'Build an upskilling plan to get role-ready':
    'Monte um plano de capacitação para ficar pronto para a vaga',

  // Résumé library
  'Saved': 'Salvos',
  'Saved!': 'Salvo!',
  'Saved résumés': 'Currículos salvos',
  'Save current résumé': 'Salvar currículo atual',
  'Your saved résumés — load one or save the current text': 'Seus currículos salvos — carregue um ou salve o texto atual',
  'Load a résumé you saved earlier': 'Carregar um currículo que você salvou antes',
  'Save this résumé for reuse': 'Salvar este currículo para reutilizar',
  'No saved résumés yet. Upload or fetch one and it’s kept here for next time.':
    'Nenhum currículo salvo ainda. Envie ou busque um e ele fica guardado aqui para a próxima vez.',
  'Clear — analyzing someone else': 'Limpar — analisando outra pessoa',
  'Tip: start typing to pick from {count} saved names — or enter anyone new.':
    'Dica: comece a digitar para escolher entre {count} nomes salvos — ou insira qualquer pessoa nova.',
  '✓ Loaded “{name}”': '✓ Carregado “{name}”',
  'Uploaded': 'Enviado',
  'Built': 'Gerado',
  'Pasted': 'Colado',
  'Résumé from URL': 'Currículo da URL',
  'Résumé': 'Currículo',
  '{name}’s résumé': 'Currículo de {name}',
  'Pasted résumé': 'Currículo colado',
  'Tailored — {title}': 'Personalizado — {title}',
  'Saved to your résumés': 'Salvo nos seus currículos',
  'résumé': 'currículo',

  // Pro tab
  'Pro Tools': 'Ferramentas Pro',
  'Premium tools to take your application further. Pick one to get started.':
    'Ferramentas premium para levar sua candidatura adiante. Escolha uma para começar.',
  'Generate a tailored, ATS-ready résumé from this analysis — download as a selectable-text PDF.':
    'Gere um currículo personalizado e pronto para ATS a partir desta análise — baixe como PDF com texto selecionável.',
  'Spin up a personal portfolio site that positions you for this role.':
    'Crie um site de portfólio pessoal que te posiciona para esta vaga.',
  'Work on behalf of a candidate across your saved analyses — built for recruiters and coaches.':
    'Atue em nome de um candidato em todas as suas análises salvas — feito para recrutadores e coaches.',
  'Résumé and Website builders need a model connection — ':
    'Os geradores de Currículo e Site precisam de uma conexão com o modelo — ',
  'add your API key': 'adicione sua chave de API',

  // Paywall / Upgrade
  'Résumé Builder': 'Gerador de Currículo',
  'Website Builder': 'Gerador de Site',
  'Recruiter Mode': 'Modo Recrutador',
  "You're Pro! 🎉": 'Você é Pro! 🎉',
  'Everything is unlocked, forever.': 'Tudo desbloqueado, para sempre.',
  'Let’s go': 'Vamos lá',
  'One payment, yours forever. Unlock:': 'Um pagamento, seu para sempre. Desbloqueie:',
  'once · lifetime': 'uma vez · vitalício',
  'Sign in to upgrade': 'Entre para fazer upgrade',
  'Pay by card / PIX': 'Pagar com cartão / PIX',
  'Secure checkout via Stripe & PayPal.': 'Pagamento seguro via Stripe e PayPal.',
  'Free trial on me': 'Teste grátis por minha conta',
  'You’ll sign in first.': 'Você fará login primeiro.',
  'Free for everyone during launch — card & PayPal coming soon.': 'Grátis para todos durante o lançamento — cartão e PayPal em breve.',
  'PayPal error — please try again.': 'Erro no PayPal — tente novamente.',
  'Could not load PayPal.': 'Não foi possível carregar o PayPal.',
  'Recruiter Mode — working on behalf of': 'Modo Recrutador — atuando em nome de',
  'Exit recruiter mode': 'Sair do modo recrutador',

  // Role prompt (onboarding funnel)
  'Welcome! Quick question': 'Bem-vindo! Uma pergunta rápida',
  'What brings you to Career Coach?': 'O que te traz ao Career Coach?',
  "I'm hiring for a team": 'Estou contratando para uma equipe',
  'Screen candidates against your open roles': 'Avalie candidatos para suas vagas abertas',
  "I'm job-seeking": 'Estou buscando emprego',
  'Prep for your own applications': 'Prepare-se para suas próprias candidaturas',

  // Website builder
  'Style': 'Estilo',
  'Building your site…': 'Construindo seu site…',
  'Generate website': 'Gerar site',
  'Draft preview — generate to create your site': 'Prévia de rascunho — gere para criar seu site',
  'Download .html': 'Baixar .html',

  // Interview tracker
  'Pin this interview to your tracker': 'Fixar esta entrevista no seu rastreador',
  'Update your pinned interview': 'Atualizar sua entrevista fixada',
  'Pin': 'Fixar',
  'Interview Tracker': 'Rastreador de Entrevistas',
  'No saved interviews yet. In Live Interview Mode, tap “Pin” to save a session here — with the date, length, company, and a snapshot from your camera.':
    'Nenhuma entrevista salva ainda. No Modo Entrevista ao Vivo, toque em "Fixar" para salvar uma sessão aqui — com data, duração, empresa e uma foto da sua câmera.',
  'Interview': 'Entrevista',
  'Hide transcript': 'Ocultar transcrição',
  'View transcript': 'Ver transcrição',
  'Delete': 'Excluir',
  'You': 'Você',
  'Interviewer': 'Entrevistador',

  // Recruiter mode
  'Pick a candidate to work on their behalf, then choose a role to open their analysis, interview prep, and résumé tools.':
    'Escolha um candidato para atuar em seu nome e depois selecione uma vaga para abrir a análise, a preparação de entrevista e as ferramentas de currículo.',
  'Candidates': 'Candidatos',
  'Roles': 'Vagas',
  'By candidate': 'Por candidato',
  'By role': 'Por vaga',
  'Pick a candidate to see every role they applied to.': 'Escolha um candidato para ver todas as vagas a que se candidatou.',
  'Pick a role to see everyone who applied.': 'Escolha uma vaga para ver todos que se candidataram.',
  'applicant': 'candidato',
  'applicants': 'candidatos',
  'Applicants for {name}': 'Candidatos para {name}',
  'All applicants': 'Todos os candidatos',
  'role': 'vaga',
  'roles': 'vagas',
  'best': 'melhor',
  'Roles for {name}': 'Vagas de {name}',
  'All roles': 'Todas as vagas',
  'No analyses yet — create some in + New Analysis.': 'Nenhuma análise ainda — crie algumas em + Nova Análise.',

  // ── v3 · Recruiter Mode (Enterprise) ──
  'your firm': 'sua empresa',
  'Recruiter sign in': 'Entrada do recrutador',
  'Choose your firm to enter your Enterprise workspace.': 'Escolha sua empresa para entrar no seu espaço Enterprise.',
  'Invited by access code?': 'Convidado por código de acesso?',
  'Enter access code': 'Digite o código de acesso',
  'Enter': 'Entrar',
  'That code didn’t match — check with your admin.': 'Esse código não confere — verifique com seu administrador.',
  'Enter your firm password to continue.': 'Digite a senha da sua empresa para continuar.',
  'Firm password': 'Senha da empresa',
  'Wrong password — try again.': 'Senha incorreta — tente de novo.',
  'Enter workspace': 'Entrar no espaço',
  '← choose a different firm': '← escolher outra empresa',
  'Enterprise access is provisioned per firm. Candidates don’t need this — they sign in from their own workspace.':
    'O acesso Enterprise é provisionado por empresa. Candidatos não precisam disso — eles entram pelo próprio espaço.',
  'Brasil': 'Brasil',
  'United States': 'Estados Unidos',
  'US West Region': 'Região Oeste dos EUA',
  'US East Region': 'Região Leste dos EUA',
  'Invite only': 'Somente por convite',
  'seats': 'assentos',
  'Sign out of the workspace': 'Sair do espaço',
  'Pipeline': 'Pipeline',
  'Talent Pool': 'Banco de Talentos',
  'Bullseye': 'Na Mosca',
  'The Pipeline': 'O Pipeline',
  'The openings in your book of business. Add a role, build its dossier, match your bench.':
    'As vagas da sua carteira de clientes. Adicione uma vaga, monte o dossiê, cruze com seu banco.',
  'Add opening': 'Adicionar vaga',
  'Add candidate': 'Adicionar candidato',
  'The Talent Pool': 'O Banco de Talentos',
  'The candidates you represent. Send each one a Career Coach prep package, powered by {firm}.':
    'Os candidatos que você representa. Envie a cada um um pacote de preparação do Career Coach, oferecido por {firm}.',
  'The Bullseye': 'Na Mosca',
  'Every candidate against every opening. Click a role to focus its ranked bench and Role Model.':
    'Cada candidato contra cada vaga. Clique numa vaga para ver seu banco ranqueado e o Modelo do Cargo.',
  'Sourcing': 'Prospecção',
  'Screening': 'Triagem',
  'Submitted': 'Enviado',
  'Interviewing': 'Entrevistando',
  'Offer': 'Proposta',
  'days': 'dias',
  'matched': 'compatíveis',
  'Top of bench:': 'Melhor do banco:',
  'Dossier': 'Dossiê',
  'Match bench': 'Cruzar banco',
  'Prep ready': 'Prep pronto',
  'Prep sent': 'Prep enviado',
  'roles matched': 'vagas compatíveis',
  'best fit:': 'melhor encaixe:',
  'Send prep': 'Enviar prep',
  'Candidate ╲ Role': 'Candidato ╲ Vaga',
  'ranked bench': 'banco ranqueado',
  'Open dossier': 'Abrir dossiê',
  'Role Model': 'Modelo do Cargo',
  'Who’s in the seat today': 'Quem ocupa o cargo hoje',
  'No role model set — add one in the dossier so candidates know who to study.':
    'Nenhum modelo definido — adicione um no dossiê para o candidato saber quem estudar.',
  'The Dossier': 'O Dossiê',
  'Hiring manager': 'Gestor da vaga',
  'Name — title': 'Nome — cargo',
  'End client': 'Cliente final',
  'Who the placement is really for': 'Para quem é de fato a colocação',
  'Interview panel': 'Banca de entrevista',
  'who the candidate will face': 'quem o candidato vai encarar',
  'Name or LinkedIn URL': 'Nome ou URL do LinkedIn',
  'Recruiter (internal)': 'Recrutador (interno)',
  'End-client stakeholder': 'Stakeholder do cliente final',
  'Remove interviewer': 'Remover entrevistador',
  'who’s in the seat today': 'quem ocupa o cargo hoje',
  'LinkedIn of who holds this role today': 'LinkedIn de quem ocupa o cargo hoje',
  'What great looks like — who the candidate should study and why.':
    'Como é a excelência — quem o candidato deve estudar e por quê.',
  'Intangibles': 'Intangíveis',
  'reads beyond the JD — private to your firm': 'leituras além da vaga — privado à sua empresa',
  'What the JD won’t tell the candidate. The real bar, the politics, the pitch angle that lands.':
    'O que a descrição da vaga não conta. A régua real, a política, o ângulo de pitch que funciona.',
  'The panel, end client and Role Model flow into the candidate’s Prep Package. Intangibles stay private to your firm and sharpen the match.':
    'Banca, cliente final e Modelo do Cargo entram no Pacote de Preparação do candidato. Os Intangíveis ficam privados à sua empresa e afiam o match.',
  'Save dossier': 'Salvar dossiê',
  'Save & send prep': 'Salvar e enviar prep',
  'Send prep package': 'Enviar pacote de preparação',
  'Deliver a tailored Career Coach prep package to your candidate.':
    'Entregue ao seu candidato um pacote de preparação sob medida do Career Coach.',
  'Select a candidate': 'Selecione um candidato',
  'for': 'para',
  'In the package · from your dossier': 'No pacote · do seu dossiê',
  'Fit & gap analysis': 'Análise de fit e lacunas',
  '{score}% match on file': '{score}% de match registrado',
  'run one first': 'rode uma antes',
  '{n} people': '{n} pessoas',
  'none in dossier': 'nenhuma no dossiê',
  'not set': 'não definido',
  'who to study': 'quem estudar',
  'Grant full platform access': 'Conceder acesso completo à plataforma',
  '{name} can run mock interviews, cue cards & builders — powered by {firm}.':
    '{name} pode fazer entrevistas simuladas, cartões de dicas e builders — oferecido por {firm}.',
  'A note from your recruiter at {firm}…': 'Um recado do seu recrutador na {firm}…',
  'Send to {name}': 'Enviar para {name}',
  'candidate': 'candidato',
  'Package on its way to {name}': 'Pacote a caminho de {name}',
  '{name} gets an email from {firm} with their prep package and a link to their own Career Coach workspace. Everything is co-branded to your firm.':
    '{name} recebe um e-mail da {firm} com o pacote de preparação e um link para o próprio espaço no Career Coach. Tudo com a marca da sua empresa.',
  '{name} gets an email from {firm} with their prep package. Everything is co-branded to your firm.':
    '{name} recebe um e-mail da {firm} com o pacote de preparação. Tudo com a marca da sua empresa.',
  'New job opening': 'Nova vaga',
  'New candidate': 'Novo candidato',
  'Match now against…': 'Cruzar agora com…',
  'optional': 'opcional',
  'candidates from your pool': 'candidatos do seu banco',
  'openings in your pipeline': 'vagas do seu pipeline',
  'Add & match {n} → Bullseye': 'Adicionar e cruzar {n} → Na Mosca',
  'capture a job description to begin': 'capture uma descrição de vaga para começar',
  'capture a résumé to begin': 'capture um currículo para começar',

  // ── v3 · The Engine Room ──
  'The Engine Room': 'A Casa de Máquinas',
  'the books, open · pay it forward · #AIforGood': 'as contas, abertas · passe adiante · #IAproBem',
  'refreshing…': 'atualizando…',
  'as of {when}': 'em {when}',
  'in the tank': 'no tanque',
  'The tank · founder’s API credit': 'O tanque · crédito de API do fundador',
  'of ${funded} still in the tank': 'de ${funded} ainda no tanque',
  '⛽ Running healthy': '⛽ Rodando saudável',
  '⚠️ Getting low': '⚠️ Ficando baixo',
  '🪫 Nearly dry': '🪫 Quase seco',
  '🎉 Just refilled': '🎉 Recém abastecido',
  'estimated': 'estimado',
  'Every analysis, résumé and mock interview runs on this. When it runs dry, the engine pauses — until someone who landed a job fills it back up.':
    'Toda análise, currículo e entrevista simulada roda com isso. Quando seca, o motor pausa — até alguém que conseguiu emprego encher de novo.',
  'Who’s visiting': 'Quem está visitando',
  'visitors today': 'visitantes hoje',
  'visitors this week': 'visitantes na semana',
  'Top countries': 'Principais países',
  'Came from': 'Vieram de',
  'Direct': 'Direto',
  'Search': 'Busca',
  'On': 'Em',
  'Mobile': 'Celular',
  'Desktop': 'Computador',
  'Tablet': 'Tablet',
  'What the engine’s doing': 'O que o motor está fazendo',
  'Analyses scored': 'Análises avaliadas',
  'Résumés built': 'Currículos criados',
  'Websites built': 'Sites criados',
  'Interviews practiced': 'Entrevistas praticadas',
  'Analyses scored / day · since Mar 9, 2026': 'Análises por dia · desde 9 mar 2026',
  'analyses': 'análises',
  'tokens burned keeping the lights on': 'de tokens queimados para manter as luzes acesas',
  'The fuel that came back': 'O combustível que voltou',
  'the tank remembers who filled it': 'o tanque lembra quem o encheu',
  'The tank remembers who filled it.': 'O tanque lembra quem o encheu.',
  'No drops yet — land a job on Career Coach and you could be the first to fuel the next person’s search.':
    'Nenhuma gota ainda — consiga um emprego no Career Coach e você pode ser o primeiro a abastecer a busca da próxima pessoa.',
  'Every number here is public and pre-aggregated — no personal data ever reaches this page. Figures are estimates, refreshed about every {n} minutes.':
    'Todo número aqui é público e pré-agregado — nenhum dado pessoal chega a esta página. Os valores são estimativas, atualizados a cada {n} minutos.',
  'Peel open The Engine Room': 'Espie A Casa de Máquinas',
  'what keeps it running →': 'o que mantém tudo rodando →',

  // ── v3 · Classifieds ──
  'Classifieds': 'Classificados',
  'The Classifieds': 'Os Classificados',
  'matched to your résumé · circle what fits': 'compatíveis com seu currículo · circule o que servir',
  'SITUATIONS MATCHING YOUR SKILLS': 'OPORTUNIDADES COMPATÍVEIS COM SUAS HABILIDADES',
  '{n} listings': '{n} anúncios',
  'Based on': 'Com base em',
  'Tap a listing to circle it in red, like you would on the morning paper.':
    'Toque num anúncio para circular em vermelho, como no jornal de domingo.',
  '✓ circled': '✓ circulado',
  'Nothing circled yet': 'Nada circulado ainda',
  '1 listing circled': '1 anúncio circulado',
  '{n} listings circled': '{n} anúncios circulados',
  'Circle the ones worth a shot.': 'Circule os que valem a tentativa.',
  'Run them through analysis to see your true match.': 'Rode a análise para ver seu match de verdade.',
  'Add a résumé in New analysis first — the paper matches against it.':
    'Adicione um currículo em Nova análise primeiro — o jornal é montado a partir dele.',
  'Run all {n}': 'Rodar todos os {n}',
  'Analyze {n} circled': 'Analisar {n} circulados',
  'Analyze circled': 'Analisar circulados',
}

const DICTS = { en: {}, pt: PT }

const LangCtx = createContext({ lang: 'en', setLang: () => {}, t: s => s })

// Brazilian IANA timezones — a permission-free signal that the user is in Brazil
// even when their browser UI language is English.
const BR_TIMEZONES = new Set([
  'America/Sao_Paulo', 'America/Bahia', 'America/Fortaleza', 'America/Recife',
  'America/Belem', 'America/Maceio', 'America/Araguaina', 'America/Santarem',
  'America/Manaus', 'America/Cuiaba', 'America/Campo_Grande', 'America/Porto_Velho',
  'America/Boa_Vista', 'America/Rio_Branco', 'America/Eirunepe', 'America/Noronha',
])

// Pick the starting language WITHOUT any geolocation prompt: an explicit saved
// choice wins; otherwise infer Portuguese from the browser's own language list
// or a Brazilian timezone. Falls back to English.
export function detectLang() {
  try {
    const saved = localStorage.getItem('cc_lang')
    if (saved === 'en' || saved === 'pt') return saved
  } catch {}
  try {
    const langs = (navigator.languages?.length ? navigator.languages : [navigator.language || ''])
      .map(l => (l || '').toLowerCase())
    if (langs.some(l => l.startsWith('pt'))) return 'pt'
    const tz = Intl.DateTimeFormat().resolvedOptions().timeZone || ''
    if (BR_TIMEZONES.has(tz)) return 'pt'
  } catch {}
  return 'en'
}

export function LanguageProvider({ children }) {
  const [lang, setLangState] = useState(detectLang)
  // Persist the inferred choice once, so getLang() (used outside React, e.g. the
  // prompt builders) agrees and the language is stable across reloads.
  useEffect(() => {
    try { if (!localStorage.getItem('cc_lang')) localStorage.setItem('cc_lang', lang) } catch {}
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])
  const setLang = useCallback(l => {
    setLangState(l)
    try { localStorage.setItem('cc_lang', l) } catch {}
  }, [])
  const t = useCallback((s, vars) => {
    let out = (lang !== 'en' && DICTS[lang]?.[s]) || s
    if (vars) for (const k in vars) out = out.split(`{${k}}`).join(vars[k])
    return out
  }, [lang])
  return <LangCtx.Provider value={{ lang, setLang, t }}>{children}</LangCtx.Provider>
}

export function useLang() {
  return useContext(LangCtx)
}

// Non-hook accessor for use outside React (e.g. prompt builders in lib/api.js).
// Mirrors the provider: saved choice, else permission-free locale inference.
export function getLang() {
  return detectLang()
}
