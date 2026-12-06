const catalogs = {
  en: {
    'common.back': 'Back',
    'common.menu': 'Menu',
    'common.on': 'On',
    'common.off': 'Off',
    'common.player': 'Player {number}',
    'common.playerInitial': 'P{number}',
    'welcome.kicker': "Let's play",
    'welcome.begin': 'Tap to begin →',
    'welcome.classroomSound': 'Classroom sound: {state}',
    'catalog.tagline': 'Classic games. One sheet of paper.',
    'catalog.dots.subtitle': 'La Hormiguita',
    'catalog.ticTacToe.subtitle': 'Three in a row',
    'catalog.comingSoon': 'Coming soon',
    'catalog.inProgress': 'Game in progress',
    'catalog.more': 'Application options',
    'ticTacToe.tagline': 'Three marks. One line.',
    'ticTacToe.menu': 'Tic-Tac-Toe menu',
    'ticTacToe.board': 'Tic-Tac-Toe board',
    'ticTacToe.symbol': 'Symbol {symbol}',
    'ticTacToe.emptyCell': 'Empty cell, row {row}, column {column}',
    'ticTacToe.markedCell': '{player}, {symbol}, row {row}, column {column}',
    'ticTacToe.drawScore': 'Draws: {count}',
    'ticTacToe.sessionDrawScore': 'Session · Draws: {count}',
    'ticTacToe.winsLabel': 'Wins',
    'ticTacToe.sessionWins': 'Session wins',
    'ticTacToe.sessionDraws': 'Session draws',
    'ticTacToe.finalScore': 'Session score',
    'ticTacToe.rules.title': 'How to Play',
    'ticTacToe.rules.tagline': 'Take turns and make three in a row!',
    'ticTacToe.rules.turn.title': 'Place one mark',
    'ticTacToe.rules.turn.body':
      'X always starts. Take turns placing your symbol in one empty square.',
    'ticTacToe.rules.win.title': 'Make a line',
    'ticTacToe.rules.win.body':
      'Win by placing three of your symbols in a horizontal, vertical, or diagonal line.',
    'ticTacToe.rules.draw.title': 'Fill the board',
    'ticTacToe.rules.draw.body':
      'If all nine squares are filled without a winning line, the game is a draw.',
    'menu.tagline': 'Two pencils. One page.',
    'menu.resume': 'Resume Game',
    'menu.new': 'New Game',
    'menu.players': 'Players & Scores',
    'menu.rules': 'How to Play',
    'menu.settings': 'Settings',
    'menu.credits': 'Credits',
    'menu.catalog': 'Back to Games',
    'setup.passPhone': 'Pass the phone to Player 2',
    'setup.pencil': 'Pencil {number} of 2',
    'setup.name': 'Your name',
    'setup.chooseInk': 'Choose your ink',
    'setup.continue': 'Continue →',
    'setup.choosePage': 'Choose a page',
    'setup.quickGame': 'Quick Game · 9 points',
    'setup.classicGame': 'Classic Game · 16 points',
    'settings.title': 'Settings',
    'settings.language': 'Language',
    'settings.languageAuto': 'Automatic ({language})',
    'settings.languageName.en': 'English',
    'settings.languageName.es': 'Spanish',
    'settings.theme': 'Theme',
    'settings.theme.system': 'System',
    'settings.theme.light': 'Light',
    'settings.theme.dark': 'Dark',
    'settings.sound': 'Pencil sounds',
    'settings.ambient': 'Classroom ambience',
    'settings.vibration': 'Vibration',
    'settings.export': 'Export data',
    'rules.title': 'How to Play',
    'rules.tagline': 'Join the dots, close the boxes, and take another turn!',
    'rules.draw.title': 'Draw one line',
    'rules.draw.body':
      'Take turns. Tap between two adjacent dots to draw a horizontal or vertical line.',
    'rules.close.title': 'Close a box',
    'rules.close.body':
      'Draw the fourth side to claim the box and score one point. Then play again.',
    'rules.win.title': 'How you win',
    'rules.win.body': 'When every box is claimed, the player with the most boxes wins.',
    'rules.playerMark.1': 'P1',
    'rules.playerMark.2': 'P2',
    'credits.title': 'Credits',
    'credits.prototype': 'Paper & Pencil Games · Prototype 0.4',
    'credits.body':
      'A collection inspired by traditional pencil-and-paper games, beginning with Dots & Boxes. Colors inspired by the PICO-8 palette. Pencil sounds recorded by Mario Martinez and played with Web Audio. Classroom ambience: Ambient Classroom Chatter by doom.blu (Freesound #636033).',
    'players.title': 'Players & Scores',
    'players.empty': 'No players yet.',
    'players.wins.one': '{count} win',
    'players.wins.other': '{count} wins',
    'players.games.one': '{count} game',
    'players.games.other': '{count} games',
    'players.boxes.one': '{count} box',
    'players.boxes.other': '{count} boxes',
    'players.losses.one': '{count} loss',
    'players.losses.other': '{count} losses',
    'players.draws.one': '{count} draw',
    'players.draws.other': '{count} draws',
    'players.boxesCaptured.one': '{count} box captured',
    'players.boxesCaptured.other': '{count} boxes captured',
    'players.winRate': '{value}% win rate',
    'players.result.win': 'Win',
    'players.result.loss': 'Loss',
    'players.result.draw': 'Draw',
    'game.horizontalLine': 'Horizontal line {row}, {column}',
    'game.verticalLine': 'Vertical line {row}, {column}',
    'game.board': 'Game board',
    'game.finalBoard': 'Final game board',
    'game.finalScore': 'Final score',
    'game.yourTurn': 'Your turn',
    'game.waiting': 'Waiting',
    'game.changeColor': 'Change color for {player}',
    'game.chooseColor': 'Choose your color',
    'game.closeColor': 'Close color selector',
    'game.options': 'Game options',
    'game.paused': 'The game is paused.',
    'game.resume': 'Resume game',
    'game.pencilSound': 'Pencil sound: {state}',
    'game.classroom': 'Classroom: {state}',
    'game.mainMenu': 'Return to Dots & Boxes menu',
    'game.restart': 'Restart match',
    'game.restartConfirmed': 'Restart confirmed',
    'game.confirmRestart': 'Confirm restart',
    'game.restartTitle': 'Restart match?',
    'game.restartWarning':
      'All lines and captured boxes will be lost. Players, colors, board size, and the starting player will stay the same.',
    'game.bothConfirm': 'Both players must confirm.',
    'game.waitingOther': 'Waiting for the other player.',
    'game.keepPlaying': 'Keep playing',
    'game.draw': 'A draw!',
    'game.winner': '{player} wins!',
    'game.result.win': 'You won!',
    'game.result.loss': 'You lost',
    'game.result.draw': 'A draw!',
    'game.yourScore': 'Your score',
    'game.rivalScore': "{player}'s score",
    'game.showResult': 'Show result',
    'game.over': 'Game over',
    'game.viewFinalBoard': 'View final board',
    'game.rematch': 'Rematch',
    'game.menu': 'Dots & Boxes menu',
    'game.replaceUnfinished': 'Replace the unfinished game?',
    'capture.3': 'Nice move!',
    'capture.4': 'Great streak!',
    'capture.5': 'Amazing run!',
    'color.darkBlue': 'Dark blue',
    'color.darkPurple': 'Dark purple',
    'color.darkGreen': 'Dark green',
    'color.brown': 'Brown',
    'color.darkGray': 'Dark gray',
    'color.lightGray': 'Light gray',
    'color.white': 'White',
    'color.red': 'Red',
    'color.orange': 'Orange',
    'color.yellow': 'Yellow',
    'color.green': 'Green',
    'color.blue': 'Blue',
    'color.indigo': 'Indigo',
    'color.pink': 'Pink',
    'color.peach': 'Peach',
  },
  es: {
    'common.back': 'Atrás',
    'common.menu': 'Menú',
    'common.on': 'Activado',
    'common.off': 'Desactivado',
    'common.player': 'Jugador {number}',
    'common.playerInitial': 'J{number}',
    'welcome.kicker': 'Juguemos',
    'welcome.begin': 'Toca para comenzar →',
    'welcome.classroomSound': 'Sonido de aula: {state}',
    'catalog.tagline': 'Juegos clásicos. Una hoja de papel.',
    'catalog.dots.subtitle': 'La Hormiguita',
    'catalog.ticTacToe.subtitle': 'Tres en raya',
    'catalog.comingSoon': 'Próximamente',
    'catalog.inProgress': 'Partida en curso',
    'catalog.more': 'Opciones de la aplicación',
    'ticTacToe.tagline': 'Tres marcas. Una línea.',
    'ticTacToe.menu': 'Menú de Tic Tac Toe',
    'ticTacToe.board': 'Tablero de Tic Tac Toe',
    'ticTacToe.symbol': 'Símbolo {symbol}',
    'ticTacToe.emptyCell': 'Casilla vacía, fila {row}, columna {column}',
    'ticTacToe.markedCell': '{player}, {symbol}, fila {row}, columna {column}',
    'ticTacToe.drawScore': 'Empates: {count}',
    'ticTacToe.sessionDrawScore': 'Sesión · Empates: {count}',
    'ticTacToe.winsLabel': 'Victorias',
    'ticTacToe.sessionWins': 'Victorias de la sesión',
    'ticTacToe.sessionDraws': 'Empates de la sesión',
    'ticTacToe.finalScore': 'Marcador de la sesión',
    'ticTacToe.rules.title': 'Cómo jugar',
    'ticTacToe.rules.tagline': '¡Túrnense y formen tres en línea!',
    'ticTacToe.rules.turn.title': 'Coloca una marca',
    'ticTacToe.rules.turn.body':
      'X siempre comienza. Túrnense para colocar su símbolo en una casilla vacía.',
    'ticTacToe.rules.win.title': 'Forma una línea',
    'ticTacToe.rules.win.body':
      'Gana quien coloque tres de sus símbolos en línea horizontal, vertical o diagonal.',
    'ticTacToe.rules.draw.title': 'Llena el tablero',
    'ticTacToe.rules.draw.body':
      'Si las nueve casillas se llenan sin una línea ganadora, la partida termina en empate.',
    'menu.tagline': 'Dos lápices. Una página.',
    'menu.resume': 'Continuar partida',
    'menu.new': 'Nueva partida',
    'menu.players': 'Jugadores y puntuaciones',
    'menu.rules': 'Cómo jugar',
    'menu.settings': 'Ajustes',
    'menu.credits': 'Créditos',
    'menu.catalog': 'Volver a los juegos',
    'setup.passPhone': 'Pasa el teléfono al Jugador 2',
    'setup.pencil': 'Lápiz {number} de 2',
    'setup.name': 'Tu nombre',
    'setup.chooseInk': 'Elige tu tinta',
    'setup.continue': 'Continuar →',
    'setup.choosePage': 'Elige una página',
    'setup.quickGame': 'Partida rápida · 9 puntos',
    'setup.classicGame': 'Partida clásica · 16 puntos',
    'settings.title': 'Ajustes',
    'settings.language': 'Idioma',
    'settings.languageAuto': 'Automático ({language})',
    'settings.languageName.en': 'Inglés',
    'settings.languageName.es': 'Español',
    'settings.theme': 'Tema',
    'settings.theme.system': 'Sistema',
    'settings.theme.light': 'Claro',
    'settings.theme.dark': 'Oscuro',
    'settings.sound': 'Sonidos de lápiz',
    'settings.ambient': 'Ambiente de aula',
    'settings.vibration': 'Vibración',
    'settings.export': 'Exportar datos',
    'rules.title': 'Cómo jugar',
    'rules.tagline': '¡Une los puntos, cierra las cajas y juega otra vez!',
    'rules.draw.title': 'Traza una línea',
    'rules.draw.body':
      'Jueguen por turnos. Toca entre dos puntos vecinos para trazar una línea horizontal o vertical.',
    'rules.close.title': 'Cierra una caja',
    'rules.close.body':
      'Traza el cuarto lado para ganar la caja y sumar un punto. Después, juega otra vez.',
    'rules.win.title': 'Cómo ganar',
    'rules.win.body': 'Cuando todas las cajas estén cerradas, gana quien tenga más cajas.',
    'rules.playerMark.1': 'J1',
    'rules.playerMark.2': 'J2',
    'credits.title': 'Créditos',
    'credits.prototype': 'Paper & Pencil Games · Prototipo 0.4',
    'credits.body':
      'Una colección inspirada en los juegos tradicionales de lápiz y papel, comenzando por Dots & Boxes. Colores inspirados en la paleta PICO-8. Sonidos de lápiz grabados por Mario Martinez y reproducidos con Web Audio. Ambiente de aula: Ambient Classroom Chatter de doom.blu (Freesound #636033).',
    'players.title': 'Jugadores y puntuaciones',
    'players.empty': 'Aún no hay jugadores.',
    'players.wins.one': '{count} victoria',
    'players.wins.other': '{count} victorias',
    'players.games.one': '{count} partida',
    'players.games.other': '{count} partidas',
    'players.boxes.one': '{count} caja',
    'players.boxes.other': '{count} cajas',
    'players.losses.one': '{count} derrota',
    'players.losses.other': '{count} derrotas',
    'players.draws.one': '{count} empate',
    'players.draws.other': '{count} empates',
    'players.boxesCaptured.one': '{count} caja capturada',
    'players.boxesCaptured.other': '{count} cajas capturadas',
    'players.winRate': '{value}% de victorias',
    'players.result.win': 'Victoria',
    'players.result.loss': 'Derrota',
    'players.result.draw': 'Empate',
    'game.horizontalLine': 'Línea horizontal {row}, {column}',
    'game.verticalLine': 'Línea vertical {row}, {column}',
    'game.board': 'Tablero de juego',
    'game.finalBoard': 'Tablero final',
    'game.finalScore': 'Puntuación final',
    'game.yourTurn': 'Tu turno',
    'game.waiting': 'En espera',
    'game.changeColor': 'Cambiar el color de {player}',
    'game.chooseColor': 'Elige tu color',
    'game.closeColor': 'Cerrar selector de color',
    'game.options': 'Opciones de partida',
    'game.paused': 'La partida está en pausa.',
    'game.resume': 'Continuar partida',
    'game.pencilSound': 'Sonido de lápiz: {state}',
    'game.classroom': 'Aula: {state}',
    'game.mainMenu': 'Volver al menú de Dots & Boxes',
    'game.restart': 'Reiniciar partida',
    'game.restartConfirmed': 'Reinicio confirmado',
    'game.confirmRestart': 'Confirmar reinicio',
    'game.restartTitle': '¿Reiniciar partida?',
    'game.restartWarning':
      'Se perderán todas las líneas y cajas capturadas. Los jugadores, colores, tamaño del tablero y jugador inicial se mantendrán.',
    'game.bothConfirm': 'Ambos jugadores deben confirmar.',
    'game.waitingOther': 'Esperando al otro jugador.',
    'game.keepPlaying': 'Seguir jugando',
    'game.draw': '¡Empate!',
    'game.winner': '¡{player} gana!',
    'game.result.win': '¡Ganaste!',
    'game.result.loss': 'Perdiste',
    'game.result.draw': '¡Empate!',
    'game.yourScore': 'Tu puntuación',
    'game.rivalScore': 'Puntuación de {player}',
    'game.showResult': 'Mostrar resultado',
    'game.over': 'Fin de la partida',
    'game.viewFinalBoard': 'Ver tablero final',
    'game.rematch': 'Revancha',
    'game.menu': 'Menú de Dots & Boxes',
    'game.replaceUnfinished': '¿Reemplazar la partida sin terminar?',
    'capture.3': '¡Buen movimiento!',
    'capture.4': '¡Gran racha!',
    'capture.5': '¡Racha increíble!',
    'color.darkBlue': 'Azul oscuro',
    'color.darkPurple': 'Morado oscuro',
    'color.darkGreen': 'Verde oscuro',
    'color.brown': 'Marrón',
    'color.darkGray': 'Gris oscuro',
    'color.lightGray': 'Gris claro',
    'color.white': 'Blanco',
    'color.red': 'Rojo',
    'color.orange': 'Naranja',
    'color.yellow': 'Amarillo',
    'color.green': 'Verde',
    'color.blue': 'Azul',
    'color.indigo': 'Índigo',
    'color.pink': 'Rosa',
    'color.peach': 'Melocotón',
  },
};

let activeLocale = 'en';

function interpolate(message, variables) {
  return message.replace(/\{(\w+)\}/g, (match, key) =>
    Object.hasOwn(variables, key) ? String(variables[key]) : match,
  );
}

export function resolveLocale(setting = 'auto', languages = []) {
  if (setting === 'en' || setting === 'es') return setting;
  for (const language of languages) {
    const primary = String(language).toLowerCase().split('-')[0];
    if (primary === 'en' || primary === 'es') return primary;
  }
  return 'en';
}

export function setLocale(locale) {
  activeLocale = locale === 'es' ? 'es' : 'en';
}

export function getLocale() {
  return activeLocale;
}

export function t(key, variables = {}) {
  const message = catalogs[activeLocale][key] ?? catalogs.en[key];
  if (message === undefined) {
    if (import.meta.env?.DEV) console.warn(`Missing translation: ${key}`);
    return key;
  }
  return interpolate(message, variables);
}

export function plural(key, count, variables = {}) {
  const category = new Intl.PluralRules(activeLocale).select(count);
  return t(`${key}.${category}`, { count: formatNumber(count), ...variables });
}

export function formatDate(value) {
  return new Intl.DateTimeFormat(activeLocale).format(new Date(value));
}

export function formatNumber(value) {
  return new Intl.NumberFormat(activeLocale).format(value);
}

export function displayPlayerName(player) {
  return player.autoPlayer
    ? t('common.player', { number: formatNumber(player.autoPlayer) })
    : player.name;
}

export function displayPlayerInitials(player) {
  if (player.autoPlayer) {
    return t('common.playerInitial', { number: formatNumber(player.autoPlayer) });
  }
  return Array.from(player.name).slice(0, 2).join('').toUpperCase();
}
