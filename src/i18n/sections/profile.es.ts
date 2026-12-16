import type { ProfileDict } from './profile'

export const profileEs: ProfileDict = {
  noTitleEquipped: 'Sin título equipado',
  cancelButton: 'Cancelar',
  iconCategoryLabels: {
    neon: 'Neón',
    face: 'Caras',
    animal: 'Animales',
    game: 'Juego',
    fx: 'Efectos',
  },

  stats: {
    heading: 'Estadísticas del jugador',
    maxDopaPercent: 'Mejor DOPA%',
    endlessBeginnerBest: 'Endless Principiante MÁX.',
    endlessIntermediateBest: 'Endless Intermedio MÁX.',
    endlessAdvancedBest: 'Endless Avanzado MÁX.',
    achievementCount: 'Logros desbloqueados',
    worldBattleWins: 'Victorias totales en Batalla Mundial',
    worldBattleWinsCount: (count) => (count === 1 ? `${count} victoria` : `${count} victorias`),
    worldBattleMaxStreak: 'Mejor racha en Batalla Mundial',
    worldBattleMaxStreakCount: (count) => (count === 1 ? `Racha de ${count} victoria` : `Racha de ${count} victorias`),
  },

  screen: {
    equipPassTitleButton: 'Equipar título exclusivo de PASS',
    subSlotLabel1: 'Secundario 1',
    subSlotLabel2: 'Secundario 2',
    editProfileButton: 'Editar perfil',
    accountLinkButton: 'Vincular cuenta',
    passAnalyticsButton: 'Análisis detallado de DOPA PASS',
    passPaywallButton: 'Más información sobre DOPA PASS',
    sentChallengesButton: 'Challenges creados',
    participatedChallengesButton: 'Challenges en los que participé',
    termsLink: 'Términos del servicio',
    privacyLink: 'Política de privacidad',
    supportLink: 'Contacto',
  },

  edit: {
    heading: 'Editar perfil',
    nicknameLabel: 'Apodo',
    nicknamePlaceholder: 'Apodo',
    chooseIconLabel: 'Elegir un icono',
    saveButton: 'Guardar',
  },

  country: {
    label: 'País / Región',
    notSet: 'Sin definir',
    pickerTitle: 'Selecciona país o región',
    searchPlaceholder: 'Busca por nombre de país o región',
    noResults: 'No se encontró ningún país o región coincidente',
    clearOption: 'Dejar sin definir',
  },

  friendProfile: {
    loading: 'Cargando…',
    loadFailed: 'No se pudo cargar este perfil',
    friendBadge: '✓ Amigo',
    requestSentBadge: 'Solicitud enviada',
    incomingRequestBadge: 'Te envió una solicitud de amistad',
    sendRequestButton: '+ Añadir amigo',
    lastUpdatedLabel: (dateText) => `Última actualización: ${dateText}`,
    removeFriendButton: 'Eliminar amigo',
    removedMessage: 'Amigo eliminado',
  },

  account: {
    heading: 'Cuenta',
    linkedProvidersHeading: 'Métodos de inicio de sesión vinculados',
    linkedStatusFallback: 'Vinculado',
    guestExplanation:
      'Estás jugando como invitado. Inicia sesión para conservar tus datos al cambiar de dispositivo (como invitado seguirás teniendo acceso a todas las funciones).',
    signInComingSoon: 'El inicio de sesión estará disponible próximamente',
    signInFailedWithProvider: (providerLabel) => `Error al iniciar sesión con ${providerLabel}. Inténtalo de nuevo.`,
    signInFailedGeneric: 'Error al iniciar sesión. Inténtalo de nuevo.',
    deletionCompleteMessage: 'Eliminación completada. Volviendo al inicio.',
    deletionFailedMessage: 'Error al eliminar. Comprueba tu conexión e inténtalo de nuevo.',
    linkedMessage: (providerLabel) => `Vinculaste tu cuenta de ${providerLabel}.`,
    alreadyLinkedElsewhereMessage: 'Esta cuenta ya está vinculada a otro jugador.',
    linkFailedMessage: 'Error al vincular. Inténtalo de nuevo.',
    signedInMessage: (providerLabel) => `Sesión iniciada con ${providerLabel}.`,
    dataDeletionHeading: 'Eliminación de datos',
    deleteDeviceButton: 'Eliminar datos de este dispositivo',
    deleteAccountButton: 'Eliminar cuenta permanentemente',
    deleteAccountConfirmTitle: '¿Eliminar tu cuenta permanentemente?',
    deleteAccountConfirmBody:
      'Se eliminarán del servidor y de este dispositivo el historial de partidas, logros, Hearts, amistades y la vinculación de tus compras en todos los dispositivos conectados, y este dispositivo cerrará sesión. Esta acción no se puede deshacer. (Nota: los registros de compra de Apple/Google no se pueden eliminar, según sus propios términos. Perderás derechos como DOPA PASS.)',
    deleteDeviceConfirmTitle: '¿Eliminar los datos de este dispositivo?',
    deleteDeviceConfirmBody:
      'Se eliminarán del servidor y de este dispositivo el historial de partidas, los logros, los Hearts y las amistades de este dispositivo. No afecta a otros dispositivos ni a la cuenta en sí. Esta acción no se puede deshacer.',
  },

  deletionModal: {
    confirmButton: 'Eliminar',
    deletingButton: 'Eliminando…',
  },

  removeFriendModal: {
    confirmTitle: (nickname) => `¿Eliminar a ${nickname} de tus amigos?`,
    confirmButton: 'Eliminar',
  },
}
