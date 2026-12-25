import type { PassDict } from './pass'

export const passEs: PassDict = {
  paywall: {
    campaignBadge: (daysLeft) => `Precio de lanzamiento · Solo durante el primer mes (quedan ${daysLeft} días)`,
    oneTimePriceSuffix: 'pago único',
    standardPriceStrike: (standardPriceText) => `Precio normal ${standardPriceText}`,
    campaignDiscountLine: (standardPriceText, discountAmountText) =>
      `Oferta de lanzamiento: ${discountAmountText} de descuento sobre el precio normal de ${standardPriceText}`,
    notSubscriptionNotice: 'No es una suscripción. Pagas una sola vez y lo tienes para siempre.',
    priceShownAtPurchaseNotice: 'El precio se mostrará en tu moneda local en la App Store.',
    foundersTitleNotice: 'Compra ahora y obtén para siempre el Title "Dopagaki Original"',
    benefits: [
      {
        title: 'Crea salas de "Batalla con amigos" para hasta 8 jugadores',
        description:
          'Crea tantas salas privadas como quieras para jugar solo con tus amigos. Los enlaces de batalla con amigos de un solo uso han desaparecido para siempre: jugar con amigos es ahora una experiencia especial, exclusiva de este modo.',
      },
      { title: 'Tus amigos siempre entran gratis', description: 'Cualquiera puede unirse y jugar en una sala que crees, gratis y tantas veces como quiera.' },
      { title: 'HEART ilimitado', description: 'Juega a DOPA RUSH y ENDLESS todo lo que quieras, sin preocuparte por el número de intentos.' },
      { title: 'Sin anuncios', description: 'Los anuncios de banner e intersticiales desaparecen por completo.' },
      { title: 'Historial completo, para siempre', description: 'Consulta todo tu historial de Challenge y World Battle, sin límite de registros.' },
      { title: 'Análisis detallado', description: 'Desbloquea la pantalla de análisis exclusiva de PASS, con tu rendimiento medio en World Battle y mucho más.' },
      { title: 'Guardado en la nube / sincronización Web-iPhone', description: 'Próximamente: comparte tus datos entre varios dispositivos.' },
      { title: 'Perfil mejorado', description: 'Tu pantalla de perfil obtiene un diseño exclusivo para PASS.' },
      { title: 'Muestra varios Titles', description: 'Luce hasta 3 Titles favoritos además del que llevas equipado.' },
      { title: 'Insignia y estilo exclusivos de PASS', description: 'Consigue una apariencia especial reservada solo para quienes tienen DOPA PASS.' },
    ],
    purchaseErrorQaFallback: 'No se pudo completar la compra (QA)',
    purchaseFailureMessage: (reason) => {
      const suffix = ` (código: ${reason})`
      switch (reason) {
        case 'account_token_unavailable':
          return `No se pudo preparar la compra. Comprueba tu conexión e inténtalo de nuevo${suffix}`
        case 'native_purchase_failed':
          return `La compra ha fallado. Inténtalo de nuevo${suffix}`
        case 'sign_in_required':
          return `Para verificar una compra anterior debes iniciar sesión. Inicia sesión desde la pantalla de Perfil y luego prueba "Restaurar compras" más abajo${suffix}`
        case 'network_error':
        case 'apple_lookup_failed':
        case 'not_configured':
        case 'identity_deleted':
        case 'token_mismatch':
          return `Se produjo un error de red al verificar tu compra. Espera un momento y prueba "Restaurar compras" más abajo${suffix}`
        case 'sandbox_not_allowed':
          return `Esta compra se identificó como una compra del entorno Apple Sandbox y no se pudo verificar con la configuración actual. Esto requiere una revisión de configuración por parte del equipo de desarrollo${suffix}`
        case 'internal_error':
          return `Se produjo un problema en el servidor al verificar tu compra. Esto requiere una revisión de configuración por parte del equipo de desarrollo. Espera un momento y prueba también "Restaurar compras" más abajo${suffix}`
        default:
          return `No se pudo completar la compra. Espera un momento y prueba "Restaurar compras"${suffix}`
      }
    },
    restoreFailureMessage: (reason) => `No se pudo restaurar. Inténtalo de nuevo (código: ${reason})`,
    restoreSuccess: 'Tu compra se ha restaurado',
    restoreNotFound: 'No se encontró ninguna compra que restaurar',
    purchaseButtonBusy: 'Procesando…',
    purchaseButtonReal: (priceText) => `Comprar por ${priceText}`,
    purchaseButtonQa: (priceText) => `Comprar por ${priceText} (QA)`,
    restoreButtonLabel: 'Restaurar compras',
    qaPurchaseNotice: '* Esta es una compra de prueba (QA) solo para Preview. No se realizará ningún cobro real (la app de iOS usa pagos reales de la App Store).',
    iosOnlyNotice: 'Por ahora, DOPA PASS solo se puede comprar desde la app de iOS',
    openAppStoreButton: 'Abrir Dopagaki en la App Store',
  },
  analytics: {
    screenTitle: 'Análisis de DOPA PASS',
    scopeNotice: '* Por ahora solo se contabilizan los datos de World Battle',
    battleRecordHeading: 'Récord en World Battle',
    wins: 'Victorias',
    losses: 'Derrotas',
    draws: 'Empates',
    currentStreak: 'Racha actual',
    maxStreak: 'Mejor racha',
    avgPerformanceHeading: (sampleSize) => `Rendimiento medio (últimas ${sampleSize} batallas)`,
    avgFinalDopaPercent: 'Media DOPA% final',
    avgBaseDopaPercent: 'Media DOPA% base',
    avgAccuracy: 'Precisión media',
    avgMaxCombo: 'Media de COMBO máximo',
    avgReactionSpeed: 'Velocidad media de reacción',
    decidedByHeading: 'Victorias por tipo de decisión',
    decidedByLabels: {
      finalDopaPercent: 'DOPA% final',
      baseDopaPercent: 'DOPA% base',
      accuracy: 'Precisión',
      maxCombo: 'COMBO máximo',
      medianCorrectReactionMs: 'Velocidad de reacción',
      exactTie: 'Empate exacto (DRAW)',
    },
    winsCountLine: (value) => `${value} victoria${value === 1 ? '' : 's'}`,
    noRecordsYet: 'Todavía no hay registros de World Battle para analizar',
    upcomingDataHeading: 'Próximamente (aún sin registrar)',
    upcomingDataBody: 'El historial partida a partida de DOPA RUSH/ENDLESS y el historial por rival de World Battle todavía no se registran.',
  },
}
