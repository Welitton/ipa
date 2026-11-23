// GERADO por scripts/gerar_catalogo_js.py a partir de solucoes.json. Não edite este arquivo.
window.IPA_CATALOGO = {
 "versao": 1,
 "solucoes": [
  {
   "id": "bsod-ao-iniciar",
   "modulo": "bsod",
   "titulo": "Tela azul ao iniciar (código desconhecido)",
   "codigo": null,
   "problema": "O computador mostra uma tela azul logo ao ligar ou ao carregar o Windows e você não sabe qual é o código de erro.",
   "sintomas": [
    "Tela azul logo ao ligar o computador ou ao carregar o Windows",
    "Aparece um código de erro, como INACCESSIBLE_BOOT_DEVICE ou CRITICAL_PROCESS_DIED",
    "O computador reinicia sozinho e pode ficar num ciclo de reinicializações"
   ],
   "causas": [
    "Driver com defeito ou incompatível, principalmente depois de uma atualização",
    "Disco com falhas, ou cabo e conexão ruins",
    "Memória RAM com defeito",
    "Arquivos do Windows corrompidos ou atualização que não terminou",
    "Superaquecimento ou fonte de alimentação instável",
    "Hardware ou periférico instalado recentemente"
   ],
   "passos": [
    "Anote o código de erro que aparece na tela (ou tire uma foto)",
    "Desconecte pendrives, HDs externos e periféricos que não sejam essenciais e reinicie",
    "Lembre o que mudou antes do problema (atualização, driver, peça nova) e desfaça essa mudança",
    "Abra o Ambiente de Recuperação do Windows (ele costuma abrir sozinho depois de algumas falhas seguidas) e tente a Restauração do Sistema ou desinstale a atualização mais recente",
    "Se o Windows iniciar, verifique a saúde do disco no CrystalDiskInfo",
    "Rode a Ferramenta de Diagnóstico de Memória do Windows para testar a RAM",
    "Faça backup dos dados importantes antes de reinstalar o sistema"
   ],
   "relacionados": [
    "disco"
   ]
  },
  {
   "id": "critical-process-died",
   "modulo": "bsod",
   "titulo": "CRITICAL_PROCESS_DIED",
   "codigo": "0x000000EF",
   "problema": "Um processo essencial do Windows parou de funcionar e o sistema não pode continuar.",
   "sintomas": [
    "Tela azul com o texto CRITICAL_PROCESS_DIED",
    "Pode ocorrer logo após uma atualização ou ao abrir um programa específico",
    "O Windows pode reiniciar em loop"
   ],
   "causas": [
    "Arquivos do sistema corrompidos",
    "Driver com defeito ou incompatível",
    "Atualização do Windows que não terminou direito",
    "Disco com setores defeituosos ou falhas de leitura",
    "Software de terceiros (antivírus, otimizadores) interferindo no sistema"
   ],
   "passos": [
    "Reinicie e veja se o Windows entra normalmente; se o erro se repetir, entre no Modo de Segurança pelo Ambiente de Recuperação do Windows",
    "Desinstale a última atualização do Windows ou o último driver ou programa instalado antes do problema",
    "Abra o Prompt de Comando como administrador e rode sfc /scannow",
    "Se o SFC não resolver, rode DISM /Online /Cleanup-Image /RestoreHealth e depois o sfc /scannow de novo",
    "Verifique a saúde do disco no CrystalDiskInfo",
    "Se nada funcionar, use a Restauração do Sistema; como último recurso, faça backup e reinstale o Windows"
   ],
   "relacionados": [
    "disco"
   ]
  },
  {
   "id": "inaccessible-boot-device",
   "modulo": "bsod",
   "titulo": "INACCESSIBLE_BOOT_DEVICE",
   "codigo": "0x0000007B",
   "problema": "O Windows não consegue acessar o disco onde está instalado durante a inicialização.",
   "sintomas": [
    "Tela azul com INACCESSIBLE_BOOT_DEVICE ao ligar",
    "Costuma aparecer após atualização, troca de disco ou mudança na BIOS",
    "O Windows não chega a carregar"
   ],
   "causas": [
    "Cabo SATA, conector ou slot M.2 com mau contato",
    "Modo do controlador de disco na BIOS alterado (AHCI, RAID ou Intel RST/VMD)",
    "Driver do controlador de armazenamento ausente ou incompatível",
    "Sistema de arquivos corrompido",
    "Disco com falha"
   ],
   "passos": [
    "Entre na BIOS/UEFI e confirme se o disco aparece na lista de dispositivos",
    "Se o disco não aparece, desligue, reconecte os cabos ou reencaixe o SSD M.2 e teste de novo",
    "Se você mexeu na BIOS ou instalou um driver de armazenamento antes do erro, desfaça essa mudança; evite trocar o modo AHCI/RAID sem necessidade, porque isso pode causar este mesmo erro",
    "Pelo Ambiente de Recuperação do Windows, rode o Reparo de Inicialização",
    "Se o disco aparece mas o erro continua, verifique a saúde dele em outro computador (CrystalDiskInfo)",
    "Faça backup dos dados antes de qualquer reinstalação"
   ],
   "relacionados": [
    "disco"
   ]
  },
  {
   "id": "irql-not-less-or-equal",
   "modulo": "bsod",
   "titulo": "IRQL_NOT_LESS_OR_EQUAL",
   "codigo": "0x0000000A",
   "problema": "Um driver ou o próprio sistema tentou acessar uma área de memória de forma indevida.",
   "sintomas": [
    "Tela azul com IRQL_NOT_LESS_OR_EQUAL",
    "Pode acontecer em momentos aleatórios ou ao usar um dispositivo específico",
    "Às vezes aparece o nome de um arquivo .sys na tela"
   ],
   "causas": [
    "Driver defeituoso ou desatualizado (rede, vídeo e áudio são comuns)",
    "Memória RAM com defeito ou mal encaixada",
    "Overclock ou perfil XMP instável",
    "Software de terceiros, como antivírus ou VPN, com driver problemático"
   ],
   "passos": [
    "Anote o arquivo .sys que aparece na tela, se houver, e pesquise a que driver ele pertence",
    "Atualize ou reverta o driver suspeito pelo Gerenciador de Dispositivos",
    "Desative temporariamente overclock e perfil XMP/EXPO na BIOS",
    "Rode o Diagnóstico de Memória do Windows ou o MemTest86",
    "Desinstale temporariamente antivírus ou VPN de terceiros e observe"
   ],
   "relacionados": []
  },
  {
   "id": "page-fault-in-nonpaged-area",
   "modulo": "bsod",
   "titulo": "PAGE_FAULT_IN_NONPAGED_AREA",
   "codigo": "0x00000050",
   "problema": "O Windows tentou usar uma área de memória que não existe ou que não deveria estar disponível.",
   "sintomas": [
    "Tela azul com PAGE_FAULT_IN_NONPAGED_AREA",
    "Pode ocorrer ao abrir um programa pesado ou ao acordar o computador",
    "Pode se repetir em horários diferentes"
   ],
   "causas": [
    "Memória RAM com defeito",
    "Driver ou software com falha (antivírus são comuns)",
    "Sistema de arquivos ou disco com erros",
    "Arquivo de paginação corrompido"
   ],
   "passos": [
    "Teste a memória com o Diagnóstico de Memória do Windows ou o MemTest86",
    "Reencaixe os pentes e teste com um por vez",
    "Atualize os drivers e desinstale software instalado pouco antes do erro",
    "Rode sfc /scannow e chkdsk C: /f como administrador (o chkdsk pede para agendar na próxima reinicialização)",
    "Verifique a saúde do disco no CrystalDiskInfo"
   ],
   "relacionados": [
    "disco"
   ]
  },
  {
   "id": "system-service-exception",
   "modulo": "bsod",
   "titulo": "SYSTEM_SERVICE_EXCEPTION",
   "codigo": "0x0000003B",
   "problema": "Um serviço do sistema falhou ao ser executado, quase sempre por causa de um driver ou programa que interage com o sistema.",
   "sintomas": [
    "Tela azul com SYSTEM_SERVICE_EXCEPTION",
    "Pode acontecer ao abrir jogos, vídeos ou programas gráficos",
    "Às vezes mostra um arquivo .sys ou .dll"
   ],
   "causas": [
    "Driver de vídeo com problema (comum)",
    "Antivírus ou outro programa de terceiros",
    "Arquivos do sistema corrompidos",
    "Atualização recente com falha"
   ],
   "passos": [
    "Anote o arquivo que aparece na tela, se houver",
    "Reinstale o driver de vídeo baixando a versão mais recente do site do fabricante",
    "Desinstale temporariamente o antivírus de terceiros",
    "Rode sfc /scannow e DISM /Online /Cleanup-Image /RestoreHealth",
    "Desinstale a última atualização do Windows se o erro começou depois dela"
   ],
   "relacionados": []
  },
  {
   "id": "kernel-security-check-failure",
   "modulo": "bsod",
   "titulo": "KERNEL_SECURITY_CHECK_FAILURE",
   "codigo": "0x00000139",
   "problema": "O Windows detectou que dados importantes do sistema foram corrompidos.",
   "sintomas": [
    "Tela azul com KERNEL_SECURITY_CHECK_FAILURE",
    "Costuma ocorrer sob carga ou após instalar drivers",
    "Pode se repetir em intervalos irregulares"
   ],
   "causas": [
    "Driver incompatível ou corrompido",
    "Memória RAM com defeito",
    "Arquivos do sistema corrompidos",
    "Disco com erros",
    "Overclock instável"
   ],
   "passos": [
    "Atualize ou reverta os drivers instalados recentemente",
    "Teste a memória (Diagnóstico de Memória do Windows ou MemTest86)",
    "Rode sfc /scannow e DISM /Online /Cleanup-Image /RestoreHealth",
    "Verifique o disco com o CrystalDiskInfo e o chkdsk",
    "Desative overclock e XMP para testar"
   ],
   "relacionados": [
    "disco"
   ]
  },
  {
   "id": "memory-management",
   "modulo": "bsod",
   "titulo": "MEMORY_MANAGEMENT",
   "codigo": "0x0000001A",
   "problema": "Foi detectado um erro grave no gerenciamento de memória do Windows.",
   "sintomas": [
    "Tela azul com MEMORY_MANAGEMENT",
    "Travamentos e reinicializações em uso pesado",
    "Pode ocorrer logo depois de instalar mais memória"
   ],
   "causas": [
    "Pente de memória defeituoso",
    "Pentes mal encaixados ou incompatíveis entre si",
    "XMP ou overclock de memória instável",
    "Driver com problema",
    "Disco com erros (menos comum)"
   ],
   "passos": [
    "Desligue, abra o gabinete e reencaixe os pentes de memória",
    "Teste um pente por vez, em slots diferentes, para achar o defeituoso",
    "Desative o XMP/EXPO na BIOS e use a velocidade padrão",
    "Rode o MemTest86 por várias passagens",
    "Se algum pente falhar nos testes, substitua-o"
   ],
   "relacionados": []
  },
  {
   "id": "driver-irql-not-less-or-equal",
   "modulo": "bsod",
   "titulo": "DRIVER_IRQL_NOT_LESS_OR_EQUAL",
   "codigo": "0x000000D1",
   "problema": "Um driver tentou acessar uma área de memória indevida em um nível de prioridade incorreto.",
   "sintomas": [
    "Tela azul com DRIVER_IRQL_NOT_LESS_OR_EQUAL",
    "Costuma mostrar o nome de um arquivo .sys (por exemplo, de rede ou vídeo)",
    "Pode começar depois de instalar ou atualizar um driver"
   ],
   "causas": [
    "Driver de rede, vídeo ou áudio com defeito ou desatualizado",
    "Software que instala drivers próprios (VPN, antivírus, virtualização)",
    "Memória RAM com defeito"
   ],
   "passos": [
    "Anote o arquivo .sys mostrado na tela e descubra a que dispositivo ele pertence",
    "Reverta o driver para a versão anterior ou instale a versão mais recente do site do fabricante",
    "Desinstale VPN, antivírus ou programa de virtualização instalado antes do erro",
    "Teste a memória com o Diagnóstico de Memória do Windows"
   ],
   "relacionados": []
  },
  {
   "id": "whea-uncorrectable-error",
   "modulo": "bsod",
   "titulo": "WHEA_UNCORRECTABLE_ERROR",
   "codigo": "0x00000124",
   "problema": "O hardware (processador, memória, disco ou placa-mãe) reportou um erro que o Windows não conseguiu corrigir.",
   "sintomas": [
    "Tela azul com WHEA_UNCORRECTABLE_ERROR",
    "Pode ocorrer sob carga alta, como jogos ou renderização",
    "Às vezes o computador reinicia sem avisar"
   ],
   "causas": [
    "Superaquecimento do processador ou da placa de vídeo",
    "Overclock ou undervolt instável",
    "Fonte de alimentação fraca ou instável",
    "Memória, disco ou processador com defeito",
    "BIOS desatualizada ou configuração incorreta"
   ],
   "passos": [
    "Desative overclock, undervolt e perfis XMP/EXPO e teste",
    "Monitore as temperaturas e limpe poeira, coolers e dissipadores",
    "Teste a memória (MemTest86) e verifique o disco (CrystalDiskInfo)",
    "Se possível, teste com outra fonte de alimentação",
    "Considere atualizar a BIOS, seguindo com cuidado as instruções do fabricante"
   ],
   "relacionados": [
    "disco"
   ]
  },
  {
   "id": "unmountable-boot-volume",
   "modulo": "bsod",
   "titulo": "UNMOUNTABLE_BOOT_VOLUME",
   "codigo": "0x000000ED",
   "problema": "O Windows não conseguiu montar o volume de inicialização, geralmente por erro no sistema de arquivos.",
   "sintomas": [
    "Tela azul com UNMOUNTABLE_BOOT_VOLUME ao ligar",
    "Pode surgir depois de um desligamento forçado ou queda de energia",
    "O Windows não chega a carregar"
   ],
   "causas": [
    "Sistema de arquivos corrompido",
    "Desligamento inesperado durante uma gravação",
    "Cabo ou conexão do disco com mau contato",
    "Disco com setores defeituosos ou perto do fim da vida útil"
   ],
   "passos": [
    "Reinicie e deixe o Reparo de Inicialização rodar, se ele aparecer",
    "No Ambiente de Recuperação, abra o Prompt de Comando e rode chkdsk C: /f (a letra do disco pode ser diferente no ambiente de recuperação)",
    "Confira os cabos e as conexões do disco",
    "Verifique a saúde do disco; se o estado for ruim, faça backup imediatamente e troque o disco",
    "Reinstale o Windows apenas depois de salvar seus dados"
   ],
   "relacionados": [
    "disco"
   ]
  },
  {
   "id": "system-thread-exception-not-handled",
   "modulo": "bsod",
   "titulo": "SYSTEM_THREAD_EXCEPTION_NOT_HANDLED",
   "codigo": "0x0000007E",
   "problema": "Uma tarefa do sistema gerou um erro que o Windows não soube tratar, geralmente ligada a um driver.",
   "sintomas": [
    "Tela azul com SYSTEM_THREAD_EXCEPTION_NOT_HANDLED",
    "Muitas vezes mostra um arquivo .sys (como o de uma placa de vídeo)",
    "Pode impedir o Windows de iniciar"
   ],
   "causas": [
    "Driver de vídeo ou de outro dispositivo incompatível",
    "Driver corrompido após uma atualização",
    "Arquivos do sistema corrompidos"
   ],
   "passos": [
    "Anote o arquivo .sys indicado na tela",
    "Entre no Modo de Segurança e remova ou reverta o driver correspondente",
    "Instale a versão mais recente do driver diretamente do fabricante",
    "Rode sfc /scannow e DISM /Online /Cleanup-Image /RestoreHealth",
    "Use a Restauração do Sistema se o erro começou após uma mudança"
   ],
   "relacionados": []
  },
  {
   "id": "dpc-watchdog-violation",
   "modulo": "bsod",
   "titulo": "DPC_WATCHDOG_VIOLATION",
   "codigo": "0x00000133",
   "problema": "Uma rotina de driver demorou demais para responder e o Windows interrompeu o sistema.",
   "sintomas": [
    "Tela azul com DPC_WATCHDOG_VIOLATION",
    "O sistema pode congelar por alguns segundos antes de travar",
    "Costuma ocorrer com SSDs ou após atualizações"
   ],
   "causas": [
    "Firmware desatualizado do SSD",
    "Driver de armazenamento incompatível",
    "Outro driver (rede, vídeo) travando",
    "Dispositivo externo com problema"
   ],
   "passos": [
    "Atualize o firmware do SSD com a ferramenta do fabricante",
    "Atualize os drivers do chipset e do controlador de armazenamento",
    "Em alguns casos ajuda usar o driver padrão da Microsoft para o controlador SATA AHCI (Gerenciador de Dispositivos)",
    "Desconecte os dispositivos externos para testar",
    "Verifique a saúde do SSD no CrystalDiskInfo"
   ],
   "relacionados": [
    "disco"
   ]
  },
  {
   "id": "video-tdr-failure",
   "modulo": "bsod",
   "titulo": "VIDEO_TDR_FAILURE",
   "codigo": "0x00000116",
   "problema": "O driver da placa de vídeo parou de responder e não conseguiu se recuperar.",
   "sintomas": [
    "Tela azul com VIDEO_TDR_FAILURE",
    "Costuma aparecer em jogos ou aplicativos gráficos",
    "A tela pode piscar ou congelar antes do erro"
   ],
   "causas": [
    "Driver de vídeo com defeito ou desatualizado",
    "Superaquecimento da placa de vídeo",
    "Overclock da placa de vídeo",
    "Fonte de alimentação insuficiente",
    "Placa de vídeo com defeito"
   ],
   "passos": [
    "Reinstale o driver de vídeo, de preferência com uma instalação limpa da versão mais recente",
    "Monitore a temperatura da placa de vídeo e limpe poeira e coolers",
    "Desative o overclock da placa de vídeo",
    "Verifique se a fonte comporta a placa de vídeo ou teste com outra fonte",
    "Se o erro continuar com driver novo e temperatura normal, suspeite da placa"
   ],
   "relacionados": []
  },
  {
   "id": "ram-pouca-lentidao",
   "modulo": "ram",
   "grupo": "Desempenho",
   "titulo": "Computador lento por falta de memória",
   "codigo": null,
   "problema": "O uso de memória fica quase sempre alto e o computador fica lento ou trava ao abrir vários programas.",
   "sintomas": [
    "Uso de memória acima de 80% no Gerenciador de Tarefas",
    "Lentidão ao alternar entre programas ou abas do navegador",
    "O disco trabalha muito, porque o Windows usa o disco como memória extra"
   ],
   "causas": [
    "Pouca memória para o que você usa: menos de 8 GB costuma ser pouco para o Windows atual com navegador e vários programas",
    "Programas abertos na inicialização do Windows",
    "Navegador com muitas abas ou extensões",
    "Programa que consome cada vez mais memória (vazamento)",
    "Programa indesejado ou malware"
   ],
   "passos": [
    "Abra o Gerenciador de Tarefas (Ctrl+Shift+Esc), aba Processos, e ordene por Memória para ver quem consome mais",
    "Feche ou desinstale o que você não usa e desative programas desnecessários na aba Inicializar",
    "Reduza as abas e as extensões do navegador",
    "Rode uma verificação com o Windows Defender",
    "Se o uso continua alto com poucos programas abertos, considere adicionar mais memória (veja o caso sobre qual memória comprar)",
    "Em computador com HDD, trocar por um SSD também melhora muito a sensação de lentidão"
   ],
   "relacionados": [
    "disco"
   ]
  },
  {
   "id": "ram-nao-reconhecida",
   "modulo": "ram",
   "grupo": "Instalação",
   "titulo": "Pente de memória não é reconhecido",
   "codigo": null,
   "problema": "Depois de instalar ou mexer nos pentes, o computador não liga, apita ou mostra menos memória do que deveria.",
   "sintomas": [
    "O computador não dá vídeo ao ligar ou emite bipes",
    "Luzes de diagnóstico da placa-mãe indicam problema de memória, nos modelos que têm",
    "O Windows mostra menos memória do que a instalada"
   ],
   "causas": [
    "Pente mal encaixado (as travas laterais precisam fechar)",
    "Slot errado: com dois pentes, a placa-mãe indica quais slots usar",
    "Memória incompatível com a placa-mãe ou com o processador (tipo, velocidade, capacidade máxima)",
    "Contatos sujos ou oxidados",
    "Pente ou slot com defeito",
    "BIOS desatualizada para a memória nova"
   ],
   "passos": [
    "Desligue o computador, tire da tomada e descarregue a eletricidade estática tocando no metal do gabinete",
    "Retire e reencaixe cada pente até as travas laterais fecharem; o encaixe exige firmeza",
    "Teste com um pente de cada vez, em um slot de cada vez, para achar o pente ou o slot defeituoso",
    "Confira no manual da placa-mãe os slots recomendados e a lista de memórias compatíveis",
    "Limpe os contatos dourados com álcool isopropílico e um pano que não solte fiapos, e deixe secar",
    "Se o problema surgiu com memória nova, atualize a BIOS seguindo as instruções do fabricante"
   ],
   "relacionados": [],
   "aviso": "Desligue e tire o computador da tomada antes de mexer nos pentes, e segure-os pelas bordas."
  },
  {
   "id": "ram-mostra-menos",
   "modulo": "ram",
   "grupo": "Capacidade",
   "titulo": "O Windows mostra menos memória do que instalei",
   "codigo": null,
   "problema": "A memória utilizável aparece menor que a instalada.",
   "sintomas": [
    "Em Sobre ou no Gerenciador de Tarefas, a memória instalada é maior que a utilizável",
    "Falta uma parte grande, como a capacidade de um pente"
   ],
   "causas": [
    "Windows de 32 bits, que só usa cerca de 3 a 4 GB",
    "Memória reservada para o vídeo integrado ou para hardware",
    "Um pente não está sendo reconhecido",
    "Opção Memória máxima marcada no msconfig",
    "Limite de memória da placa-mãe ou do processador"
   ],
   "passos": [
    "Use a ferramenta Onde foi parar minha memória, nesta página, para ver qual caso se parece com o seu",
    "Em Configurações, Sistema, Sobre, confira se o tipo de sistema é de 64 bits",
    "No Gerenciador de Tarefas, aba Desempenho, Memória, veja o valor de Reservada para hardware",
    "Abra o msconfig, aba Inicialização, Opções avançadas, e desmarque Memória máxima se estiver marcada",
    "Entre na BIOS e confira se todos os pentes aparecem; se não, siga o caso de pente não reconhecido",
    "Consulte o limite de memória da sua placa-mãe e do seu processador no site do fabricante"
   ],
   "relacionados": []
  },
  {
   "id": "ram-xmp-instavel",
   "modulo": "ram",
   "grupo": "Estabilidade",
   "titulo": "Travamentos depois de ativar o XMP ou EXPO",
   "codigo": null,
   "problema": "O computador trava, reinicia ou mostra tela azul depois de ativar o perfil de velocidade da memória na BIOS.",
   "sintomas": [
    "Tela azul ou reinicializações com jogos e programas pesados",
    "O computador não liga depois de ativar o perfil",
    "As falhas desaparecem ao voltar para a velocidade padrão"
   ],
   "causas": [
    "Perfil XMP (Intel) ou EXPO (AMD) além do que a placa-mãe ou o processador sustentam",
    "Pentes de kits diferentes misturados",
    "Tensão ou temporizações que o controlador de memória do processador não aguenta",
    "BIOS desatualizada"
   ],
   "passos": [
    "Entre na BIOS e desative o perfil XMP/EXPO para voltar à velocidade padrão; se o computador não ligar, use o Clear CMOS da placa-mãe",
    "Se o problema sumir, o perfil estava instável para o seu conjunto",
    "Atualize a BIOS e tente o perfil de novo",
    "Tente uma velocidade intermediária em vez do perfil completo",
    "Use sempre pentes do mesmo kit, de preferência vendidos juntos",
    "Teste a estabilidade com o MemTest86, por várias passagens"
   ],
   "relacionados": [
    "bsod"
   ],
   "aviso": "O Clear CMOS volta as configurações da BIOS ao padrão; anote as que você alterou."
  },
  {
   "id": "ram-erros-memtest",
   "modulo": "ram",
   "grupo": "Estabilidade",
   "titulo": "O teste de memória acusou erros",
   "codigo": null,
   "problema": "O MemTest86 ou o Diagnóstico de Memória do Windows encontrou erros.",
   "sintomas": [
    "Erros no MemTest86",
    "O Diagnóstico de Memória do Windows relata problemas",
    "Telas azuis e travamentos sem causa clara"
   ],
   "causas": [
    "Pente de memória defeituoso",
    "Slot da placa-mãe com defeito",
    "Configuração instável (XMP/EXPO, overclock)",
    "Fonte de alimentação ou placa-mãe com problema (menos comum)"
   ],
   "passos": [
    "Desative XMP/EXPO e overclock e repita o teste",
    "Teste um pente por vez, em um slot de cada vez",
    "Se o erro acompanha o pente, ele está defeituoso: troque, usando a garantia se possível",
    "Se o erro acompanha o slot, evite esse slot e procure a assistência da placa-mãe",
    "Qualquer erro confirmado já é motivo para trocar o pente: memória com erros corrompe dados"
   ],
   "relacionados": [
    "bsod"
   ]
  },
  {
   "id": "ram-canal-simples",
   "modulo": "ram",
   "grupo": "Desempenho",
   "titulo": "Memória em canal simples (single channel)",
   "codigo": null,
   "problema": "Os pentes funcionam, mas o desempenho, principalmente de vídeo integrado e jogos, é menor que o esperado.",
   "sintomas": [
    "Taxa de quadros baixa em jogos com vídeo integrado",
    "Há um único pente instalado",
    "Programas como o CPU-Z indicam canal simples (Single)"
   ],
   "causas": [
    "Apenas um pente instalado",
    "Pentes colocados em slots que não formam par",
    "Pentes de capacidades muito diferentes"
   ],
   "passos": [
    "Confira no manual da placa-mãe em quais slots instalar dois pentes para formar canal duplo",
    "Prefira dois pentes iguais (por exemplo, 2 x 8 GB) em vez de um único de maior capacidade, quando o orçamento permitir",
    "Confirme o resultado em um programa como o CPU-Z, na aba Memory"
   ],
   "relacionados": []
  },
  {
   "id": "ram-upgrade-compatibilidade",
   "modulo": "ram",
   "grupo": "Upgrade",
   "titulo": "Qual memória comprar para o meu computador",
   "codigo": null,
   "problema": "Você quer adicionar ou trocar memória e precisa saber o que é compatível.",
   "sintomas": [
    "Quer aumentar a memória",
    "Não sabe se é DDR3, DDR4 ou DDR5",
    "Não sabe se o computador aceita mais pentes"
   ],
   "causas": [
    "Cada geração (DDR3, DDR4, DDR5) usa um encaixe diferente e não é intercambiável",
    "Notebooks usam pentes menores (SODIMM), diferentes dos de desktop",
    "A placa-mãe e o processador definem o tipo, a velocidade e a capacidade máxima aceitos",
    "Alguns notebooks têm a memória soldada, sem possibilidade de troca"
   ],
   "passos": [
    "Descubra o modelo exato da placa-mãe ou do notebook (programa CPU-Z ou etiqueta do equipamento)",
    "Consulte no site do fabricante o tipo de memória, o número de slots e a capacidade máxima",
    "Veja os pentes atuais no CPU-Z, aba SPD, para comprar um modelo parecido",
    "Compre um kit de dois pentes iguais, quando possível, para usar canal duplo",
    "Respeite o tipo (DDR3, DDR4 ou DDR5) e se é de desktop (DIMM) ou de notebook (SODIMM)",
    "Em caso de dúvida, compare com a lista de memórias compatíveis do fabricante"
   ],
   "relacionados": [],
   "aviso": "Antes de comprar, confirme no manual ou no site do fabricante: um pente incompatível não funciona."
  },
  {
   "id": "ram-vazamento",
   "modulo": "ram",
   "grupo": "Desempenho",
   "titulo": "O uso de memória só aumenta com o tempo",
   "codigo": null,
   "problema": "Um programa vai ocupando cada vez mais memória até o computador ficar lento.",
   "sintomas": [
    "O uso de memória cresce mesmo sem abrir novos programas",
    "O computador melhora depois de reiniciar",
    "Um mesmo processo aparece no topo da lista de memória"
   ],
   "causas": [
    "Programa com falha de gerenciamento de memória (vazamento)",
    "Driver com problema",
    "Navegador com muitas abas ou extensões",
    "Software desatualizado"
   ],
   "passos": [
    "No Gerenciador de Tarefas, ordene por Memória e anote o processo que mais cresce",
    "Atualize ou reinstale o programa responsável",
    "Desative as extensões do navegador e teste",
    "Atualize os drivers (vídeo, rede) e o Windows",
    "Como alívio, reiniciar o programa ou o computador libera a memória"
   ],
   "relacionados": []
  },
  {
   "id": "pc-esquenta-e-desliga",
   "modulo": "temperatura",
   "grupo": "Temperatura",
   "titulo": "O computador esquenta e desliga sozinho",
   "codigo": null,
   "problema": "O computador desliga ou reinicia de repente, geralmente durante jogos ou tarefas pesadas, e esquenta muito.",
   "sintomas": [
    "Desliga ou reinicia sob carga",
    "Ventoinhas muito altas antes de desligar",
    "Gabinete ou saída de ar muito quente"
   ],
   "causas": [
    "Poeira acumulada em dissipadores e filtros",
    "Cooler do processador mal encaixado ou pasta térmica seca",
    "Fluxo de ar ruim no gabinete",
    "Ventoinha parada ou com defeito",
    "Fonte de alimentação sobrecarregada (veja os casos de energia)",
    "Overclock ou tensão alta"
   ],
   "passos": [
    "Monitore as temperaturas com um programa como o HWiNFO ou o HWMonitor durante o uso",
    "Desligue, tire da tomada e limpe a poeira com ar comprimido ou pincel macio, sem encostar nos componentes",
    "Confirme que todas as ventoinhas giram e que o ar entra por um lado do gabinete e sai pelo outro",
    "Reencaixe o cooler do processador e, se a pasta térmica estiver velha, troque-a",
    "Desative o overclock e teste de novo",
    "Se as temperaturas estão normais e o computador ainda desliga, investigue a fonte de alimentação"
   ],
   "relacionados": []
  },
  {
   "id": "ventoinhas-barulhentas",
   "modulo": "temperatura",
   "grupo": "Temperatura",
   "titulo": "Ventoinhas barulhentas ou girando o tempo todo",
   "codigo": null,
   "problema": "As ventoinhas ficam altas mesmo com o computador em repouso.",
   "sintomas": [
    "Barulho constante de ventoinha",
    "As ventoinhas aceleram em tarefas leves",
    "Zumbido, atrito ou estalos"
   ],
   "causas": [
    "Poeira nas pás e nos dissipadores",
    "Processos em segundo plano mantendo o processador ocupado",
    "Curva de ventoinhas agressiva na BIOS",
    "Rolamento de ventoinha desgastado",
    "Ambiente quente ou gabinete abafado"
   ],
   "passos": [
    "Veja no Gerenciador de Tarefas se algum processo mantém o uso do processador alto em repouso",
    "Limpe a poeira, com o computador desligado e fora da tomada",
    "Ajuste a curva das ventoinhas na BIOS (modos como Silent ou Standard)",
    "Barulho de atrito ou estalo indica ventoinha com defeito: troque-a",
    "Melhore a ventilação do ambiente e do gabinete"
   ],
   "relacionados": []
  },
  {
   "id": "cpu-alta-em-repouso",
   "modulo": "temperatura",
   "grupo": "Temperatura",
   "titulo": "Processador quente mesmo em repouso",
   "codigo": null,
   "problema": "A temperatura do processador fica alta mesmo sem nenhum programa pesado aberto.",
   "sintomas": [
    "Temperatura acima de 60 °C em repouso",
    "Ventoinha do processador em rotação alta",
    "O desempenho cai com o tempo"
   ],
   "causas": [
    "Pasta térmica seca ou mal aplicada",
    "Cooler mal fixado ou com a película de proteção ainda no lugar",
    "Processo em segundo plano usando o processador",
    "Poeira no dissipador"
   ],
   "passos": [
    "Verifique no Gerenciador de Tarefas se o uso do processador está mesmo baixo",
    "Reinstale o cooler: confira se a película de proteção foi retirada e se as travas estão firmes",
    "Troque a pasta térmica, aplicando uma camada fina",
    "Limpe a poeira do dissipador e das ventoinhas",
    "Use o plano de energia Equilibrado e atualize a BIOS e o driver de chipset"
   ],
   "relacionados": [],
   "aviso": "Desligue e tire da tomada antes de abrir o gabinete, e manuseie o processador e o cooler com cuidado."
  },
  {
   "id": "throttling-desempenho",
   "modulo": "temperatura",
   "grupo": "Temperatura",
   "titulo": "O desempenho cai com o calor (throttling)",
   "codigo": null,
   "problema": "O computador começa rápido e vai ficando mais lento, porque reduz a velocidade para não passar do limite de temperatura.",
   "sintomas": [
    "A taxa de quadros cai depois de alguns minutos de jogo",
    "A frequência do processador ou da placa de vídeo cai sob carga",
    "As temperaturas chegam perto do limite do componente",
    "SSD NVMe fica lento em cópias longas"
   ],
   "causas": [
    "Resfriamento insuficiente para o componente",
    "Pasta ou pads térmicos envelhecidos",
    "Fluxo de ar ruim",
    "SSD NVMe sem dissipador em slot com pouco ar",
    "Notebook com ventilação obstruída"
   ],
   "passos": [
    "Monitore frequência e temperatura durante uma carga longa (por exemplo, com o HWiNFO)",
    "Limpe a poeira e melhore o fluxo de ar",
    "Renove a pasta térmica do processador e, se tiver experiência, da placa de vídeo",
    "Coloque um dissipador no SSD NVMe se ele não tiver",
    "Em notebook, use sobre superfície rígida e limpa e considere uma base com ventoinha"
   ],
   "relacionados": [
    "disco"
   ]
  },
  {
   "id": "pasta-termica",
   "modulo": "temperatura",
   "grupo": "Temperatura",
   "titulo": "Quando e como trocar a pasta térmica",
   "codigo": null,
   "problema": "Você quer saber se está na hora de trocar a pasta térmica e como fazer isso com segurança.",
   "sintomas": [
    "Temperaturas subindo ao longo do tempo sem mudança de uso",
    "Computador com alguns anos sem manutenção",
    "Cooler removido recentemente"
   ],
   "causas": [
    "A pasta seca com o tempo e perde a capacidade de conduzir calor",
    "Aplicação anterior em excesso ou insuficiente"
   ],
   "passos": [
    "Desligue, tire da tomada e remova o cooler seguindo o manual",
    "Limpe a pasta velha do processador e da base do cooler com álcool isopropílico e um pano que não solte fiapos",
    "Aplique uma pequena quantidade (do tamanho de um grão de ervilha) no centro do processador",
    "Recoloque o cooler e aperte as travas de forma uniforme, em cruz",
    "Monitore as temperaturas para confirmar a melhora"
   ],
   "relacionados": [],
   "aviso": "Não force o cooler: se ele estiver colado, gire levemente para soltar. Em notebooks, siga o manual de serviço do modelo."
  },
  {
   "id": "notebook-esquentando",
   "modulo": "temperatura",
   "grupo": "Temperatura",
   "titulo": "Notebook esquentando demais",
   "codigo": null,
   "problema": "O notebook fica muito quente ao toque, com ventoinha alta ou desempenho reduzido.",
   "sintomas": [
    "Teclado e base muito quentes",
    "Ventoinha em rotação alta",
    "Lentidão e desligamentos sob carga"
   ],
   "causas": [
    "Saídas de ar obstruídas (cama, sofá, colo)",
    "Poeira acumulada",
    "Pasta térmica seca",
    "Bateria envelhecida ou inchada",
    "Programas pesados em segundo plano"
   ],
   "passos": [
    "Use sobre superfície rígida e deixe as saídas de ar livres",
    "Veja o consumo de processador no Gerenciador de Tarefas",
    "Use o plano de energia Equilibrado ou Economia fora de tarefas pesadas",
    "Limpe a poeira e renove a pasta térmica, preferindo uma assistência técnica se o modelo for difícil de abrir",
    "Se a bateria estiver inchada, pare de usar o notebook e procure assistência"
   ],
   "relacionados": [],
   "aviso": "Bateria inchada é risco de incêndio: desligue, não carregue e procure assistência técnica."
  },
  {
   "id": "pc-nao-liga",
   "modulo": "temperatura",
   "grupo": "Energia",
   "titulo": "O computador não liga",
   "codigo": null,
   "problema": "Ao apertar o botão, nada acontece, ou o computador liga e desliga em seguida.",
   "sintomas": [
    "Sem luzes nem ventoinhas",
    "Liga por um instante e desliga",
    "Liga, mas não dá vídeo"
   ],
   "causas": [
    "Cabo, tomada ou filtro de linha com defeito",
    "Chave da fonte desligada ou fonte com defeito",
    "Cabos internos soltos (placa-mãe, processador, placa de vídeo)",
    "Botão do gabinete desconectado",
    "Memória ou placa de vídeo mal encaixadas",
    "Curto-circuito"
   ],
   "passos": [
    "Teste outra tomada e outro cabo de energia, sem filtro de linha ou estabilizador",
    "Confirme que a chave atrás da fonte está na posição ligada",
    "Desligue da tomada e confira os cabos de energia da placa-mãe (24 pinos), do processador (4 ou 8 pinos) e da placa de vídeo",
    "Reencaixe a memória e a placa de vídeo",
    "Desconecte os dispositivos não essenciais e tente ligar só com o básico",
    "Se a fonte for suspeita, teste com outra fonte compatível"
   ],
   "relacionados": [
    "ram"
   ],
   "aviso": "Nunca abra a fonte de alimentação: ela guarda carga elétrica mesmo desligada. Em caso de suspeita, troque a fonte."
  },
  {
   "id": "reinicia-sob-carga",
   "modulo": "temperatura",
   "grupo": "Energia",
   "titulo": "O computador reinicia ou desliga em jogos e tarefas pesadas",
   "codigo": null,
   "problema": "O computador funciona bem em tarefas leves, mas desliga ou reinicia quando a carga aumenta.",
   "sintomas": [
    "Desliga em jogos, sem tela azul",
    "Reinicia quando a placa de vídeo é exigida",
    "Temperaturas normais antes do desligamento"
   ],
   "causas": [
    "Fonte de alimentação com potência insuficiente para o conjunto",
    "Fonte desgastada ou de baixa qualidade",
    "Cabos de energia da placa de vídeo mal conectados ou em adaptadores inadequados",
    "Tomada ou instalação elétrica com problema"
   ],
   "passos": [
    "Use a calculadora de fonte desta página para estimar o consumo do seu conjunto",
    "Compare com a potência da fonte e com a recomendada pelo fabricante da placa de vídeo",
    "Confira se os cabos de energia da placa de vídeo estão firmemente encaixados",
    "Evite filtros de linha e adaptadores baratos; teste direto na tomada",
    "Se a fonte for antiga ou de procedência duvidosa, troque por uma de marca confiável com certificação 80 PLUS"
   ],
   "relacionados": []
  },
  {
   "id": "fonte-suficiente",
   "modulo": "temperatura",
   "grupo": "Energia",
   "titulo": "Como saber se a fonte é suficiente",
   "codigo": null,
   "problema": "Você vai trocar a placa de vídeo ou o processador e quer saber se a fonte atual aguenta.",
   "sintomas": [
    "Vai instalar uma placa de vídeo mais potente",
    "Fonte genérica ou sem informação clara de potência",
    "Reinicializações depois de um upgrade"
   ],
   "causas": [
    "Cada componente soma ao consumo total do computador",
    "Placas de vídeo e processadores têm picos de consumo acima da média",
    "A potência impressa em fontes de baixa qualidade nem sempre é real"
   ],
   "passos": [
    "Descubra o consumo do processador e da placa de vídeo nas especificações do fabricante",
    "Use a calculadora de fonte desta página para estimar o consumo e a fonte recomendada",
    "Confira também a fonte mínima recomendada pelo fabricante da placa de vídeo",
    "Confirme que a fonte tem os conectores necessários (por exemplo, de 8 pinos para a placa de vídeo)",
    "Prefira marcas confiáveis e fontes com certificação 80 PLUS"
   ],
   "relacionados": []
  },
  {
   "id": "cheiro-queimado-estufado",
   "modulo": "temperatura",
   "grupo": "Energia",
   "titulo": "Cheiro de queimado ou componente estufado",
   "codigo": null,
   "problema": "Há cheiro de queimado, faíscas ou capacitores estufados em algum componente.",
   "sintomas": [
    "Cheiro de queimado saindo do gabinete",
    "Capacitores com o topo abaulado ou vazando",
    "Bateria de notebook inchada"
   ],
   "causas": [
    "Componente em curto ou superaquecido",
    "Fonte de alimentação com defeito",
    "Capacitores envelhecidos",
    "Bateria de lítio danificada"
   ],
   "passos": [
    "Desligue imediatamente e tire o computador da tomada",
    "Não ligue de novo antes de identificar a causa",
    "Procure assistência técnica; não tente abrir a fonte de alimentação",
    "Bateria inchada: pare de usar, não carregue e descarte em local apropriado"
   ],
   "relacionados": [],
   "aviso": "Cheiro de queimado, faíscas ou bateria inchada são riscos de incêndio: desligue e procure assistência."
  }
 ]
};
