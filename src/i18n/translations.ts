export type Language = 'ar' | 'en';
export type NumeralSystem = 'latn' | 'arab';

export interface EstateTranslations {
  auth: {
    subtitle: string;
    emailPlaceholder: string;
    passwordPlaceholder: string;
    signIn: string;
    signingIn: string;
    invalidCredentials: string;
    inactiveProfile: string;
  };
  nav: {
    home: string;
    salesGroup: string;
    clients: string;
    matcher: string;
    catalogGroup: string;
    catalog: string;
    payment: string;
    roi: string;
    compare: string;
    departmentsGroup: string;
    marketing: string;
    legal: string;
    accounting: string;
    hr: string;
    reports: string;
    adminGroup: string;
    team: string;
    audit: string;
    settings: string;
    preferences: string;
    signOut: string;
  };
  topbar: {
    workspace: string;
    searchPlaceholder: string;
    newClient: string;
    notificationsTitle: string;
    escalationsTitle: string;
    noNotifications: string;
    markAllRead: string;
    openMenu: string;
    closeMenu: string;
    languageLabel: string;
  };
  home: {
    welcome: string;
    subtitle: string;
    scopeLabel: string;
    escalationsTitle: string;
    escalationsSub: string;
    noEscalations: string;
    dueTodayTitle: string;
    pipelineTitle: string;
    targetProgressTitle: string;
    kpis: {
      visibleClients: string;
      overdueAlerts: string;
      escalatedToManager: string;
      availableUnits: string;
      contractsValue: string;
    };
  };
  clients: {
    title: string;
    subtitle: string;
    addClient: string;
    importExcel: string;
    downloadTemplate: string;
    exportCsv: string;
    searchPlaceholder: string;
    allStages: string;
    allReps: string;
    reassignSelected: string;
    colClient: string;
    colPhone: string;
    colSector: string;
    colBudget: string;
    colStage: string;
    colOwner: string;
    colNextFollowup: string;
    colActions: string;
    phoneHidden: string;
    duplicatePhone: string;
    importTitle: string;
    importDesc: string;
    distModeLabel: string;
    distRoundRobin: string;
    distSingleRep: string;
    distFromSheet: string;
    selectRepsLabel: string;
    confirmImport: string;
    emptyTitle: string;
    emptyDesc: string;
  };
  marketing: {
    title: string;
    subtitle: string;
    addCampaign: string;
    captureLeadBtn: string;
    totalBudget: string;
    totalLeads: string;
    avgCpl: string;
    conversionRate: string;
    channelCol: string;
    budgetCol: string;
    leadsCol: string;
    contractedCol: string;
    cplCol: string;
    roiCol: string;
  };
  legal: {
    title: string;
    subtitle: string;
    tabContracts: string;
    tabVault: string;
    uploadDoc: string;
    approveContract: string;
    totalContracts: string;
    pendingReview: string;
    expiringReservations: string;
    verifiedDocs: string;
  };
  accounting: {
    title: string;
    subtitle: string;
    tabInstallments: string;
    tabChecks: string;
    tabCommissions: string;
    tabTreasury: string;
    totalCollected: string;
    pendingInstallments: string;
    overdueInstallments: string;
    totalCommissions: string;
    netTreasury: string;
    addInstallment: string;
    addCheck: string;
    addCommission: string;
    splitCommissionBtn: string;
    addTransaction: string;
    recordPayment: string;
    approveCommission: string;
    markPaid: string;
    syncFromContracts: string;
  };
  hr: {
    title: string;
    subtitle: string;
    tabOrgChart: string;
    tabEmployees: string;
    tabTargets: string;
    tabAttendance: string;
    tabLeaves: string;
    tabPayroll: string;
    totalEmployees: string;
    activeDepartments: string;
    presentToday: string;
    pendingLeaves: string;
    checkInBtn: string;
    checkOutBtn: string;
    requestLeaveBtn: string;
    editEmployeeBtn: string;
    setTargetBtn: string;
    generatePayrollBtn: string;
    directManager: string;
    subordinatesCount: string;
    approveBtn: string;
    rejectBtn: string;
  };
  catalog: {
    title: string;
    subtitle: string;
    tabUnits: string;
    tabProjects: string;
    tabDevelopers: string;
    addDeveloper: string;
    addProject: string;
    addUnit: string;
    importUnits: string;
    downloadTemplate: string;
    searchPlaceholder: string;
  };
  matcher: {
    title: string;
    subtitle: string;
    selectClient: string;
    downAvailable: string;
    maxMonthly: string;
    maxYears: string;
    sectorFilter: string;
    searchBtn: string;
    suggestToClient: string;
  };
  payment: {
    title: string;
    subtitle: string;
    selectUnit: string;
    totalPrice: string;
    downPct: string;
    deliveryPct: string;
    maintenancePct: string;
    discountPct: string;
    years: string;
    frequency: string;
    printOffer: string;
  };
  roi: {
    title: string;
    subtitle: string;
    unitPrice: string;
    downPct: string;
    discountPct: string;
    discountMode: string;
    discountModeTotal: string;
    discountModeAfterDown: string;
    paymentStart: string;
    startImmediate: string;
    start6m: string;
    start12m: string;
    startDelivery: string;
    installmentYears: string;
    monthlyRent: string;
    postDeliveryGrowth: string;
    deliveryYears: string;
    exitCostPct: string;
    exitYear: string;
    tabAnalysis: string;
    tabExit: string;
    printReportBtn: string;
    downloadHtmlBtn: string;
    contractualPrice: string;
    downPaymentValue: string;
    monthlyInstallment: string;
    totalInstallments: string;
    totalRentCollected: string;
    rentUsedForInstallments: string;
    netOutOfPocket: string;
    outOfPocketPct: string;
    deliveryValue: string;
    finalValue: string;
    breakEvenPrice: string;
    safeExitPrice: string;
    buyerCashRequired: string;
    remainingDebt: string;
    expectedMarketValue: string;
    netSaleProceeds: string;
    expectedNetProfit: string;
    roiOnCapital: string;
    equityBeforeCosts: string;
    yearCol: string;
    installmentsCol: string;
    rentCol: string;
    pocketCol: string;
    coverageCol: string;
    unitValueCol: string;
    remainingCol: string;
    cumRentCol: string;
    cashPaidCol: string;
    netProfitCol: string;
    disclaimer: string;
  };
  compare: {
    title: string;
    subtitle: string;
  };
  reports: {
    title: string;
    subtitle: string;
    tabExecutive: string;
    tabSales: string;
    tabCatalog: string;
    tabAccounting: string;
    tabHr: string;
    tabMarketing: string;
    tabLegal: string;
    tabAudit: string;
    exportSectionExcel: string;
    exportFullExcel: string;
    exportCsv: string;
    printReport: string;
    fromDate: string;
    toDate: string;
    presetAll: string;
    presetThisMonth: string;
    presetLastMonth: string;
    presetQuarter: string;
    presetYear: string;
  };
  admin: {
    teamTitle: string;
    teamSubtitle: string;
    newUserBtn: string;
    auditTitle: string;
    auditSubtitle: string;
    settingsTitle: string;
    settingsSubtitle: string;
    sqlUpgradeBtn: string;
  };
  preferences: {
    title: string;
    subtitle: string;
    languageSectionTitle: string;
    languageSectionDesc: string;
    arabicTitle: string;
    arabicDesc: string;
    englishTitle: string;
    englishDesc: string;
    numeralSectionTitle: string;
    numeralSectionDesc: string;
    westernDigits: string;
    arabicDigits: string;
    savedNotice: string;
  };
  common: {
    save: string;
    cancel: string;
    close: string;
    edit: string;
    delete: string;
    loading: string;
    egp: string;
    sqm: string;
    years: string;
    noPermission: string;
    all: string;
  };
}

export const translations: Record<Language, EstateTranslations> = {
  ar: {
    auth: {
      subtitle: 'BS Trade Enterprise — منصة إدارة المبيعات والحسابات والموارد البشرية.',
      emailPlaceholder: 'البريد الإلكتروني',
      passwordPlaceholder: 'كلمة المرور',
      signIn: 'تسجيل الدخول',
      signingIn: 'جاري تسجيل الدخول...',
      invalidCredentials: 'البريد الإلكتروني أو كلمة المرور غير صحيحة.',
      inactiveProfile: 'الحساب غير مُفعّل — راجع مدير النظام.',
    },
    nav: {
      home: 'مركز القيادة',
      salesGroup: 'المبيعات والعملاء',
      clients: 'العملاء والمتابعات',
      matcher: 'مطابقة الميزانية',
      catalogGroup: 'الكتالوج وأدوات البيع',
      catalog: 'الشركات والمشاريع والوحدات',
      payment: 'حاسبة السداد والعروض',
      roi: 'حاسبة العائد والخروج الآمن',
      compare: 'مقارنة المشاريع',
      departmentsGroup: 'أقسام الشركة',
      marketing: 'التسويق والحملات',
      legal: 'الشؤون القانونية والعقود',
      accounting: 'قسم الحسابات والمالية',
      hr: 'الموارد البشرية والهيكل',
      reports: 'التقارير المجمعة',
      adminGroup: 'الإدارة والأمان',
      team: 'الموظفون والصلاحيات',
      audit: 'سجل التدقيق',
      settings: 'الهوية والترقية',
      preferences: 'اللغة والعرض',
      signOut: 'تسجيل الخروج',
    },
    topbar: {
      workspace: 'مساحة العمل',
      searchPlaceholder: 'بحث سريع عن عميل أو وحدة أو موظف...',
      newClient: 'عميل جديد',
      notificationsTitle: 'التنبيهات وإشعارات التأخير',
      escalationsTitle: 'تصعيد تأخيرات المتابعة (أكثر من ساعة)',
      noNotifications: 'لا توجد إشعارات غير مقروءة حالياً.',
      markAllRead: 'تعليم الكل كمقروء',
      openMenu: 'فتح القائمة',
      closeMenu: 'إغلاق القائمة',
      languageLabel: 'اللغة',
    },
    home: {
      welcome: 'أهلاً',
      subtitle: 'لوحة موحدة حسب صلاحياتك وتسلسلك الوظيفي داخل الشركة.',
      scopeLabel: 'نطاق الرؤية الحالي',
      escalationsTitle: 'تنبيهات التأخير والتصعيد الإداري',
      escalationsSub: 'يظهر التأخير للموظف فور انتهاء الموعد، ويُصعّد تلقائياً لمديره بعد مرور 60 دقيقة.',
      noEscalations: 'لا توجد متابعات متأخرة في نطاقك حالياً.',
      dueTodayTitle: 'متابعات اليوم والقادمة',
      pipelineTitle: 'مراحل العملاء في نطاقك',
      targetProgressTitle: 'تحقيق التارجت الشهري',
      kpis: {
        visibleClients: 'العملاء في نطاقك',
        overdueAlerts: 'متابعات متأخرة',
        escalatedToManager: 'تصعيد للمدير (> ساعة)',
        availableUnits: 'الوحدات المتاحة',
        contractsValue: 'قيمة التعاقدات',
      },
    },
    clients: {
      title: 'العملاء والمتابعات (CRM)',
      subtitle: 'تحكم كامل بالصلاحيات، إخفاء/كشف الأرقام، تحويل العملاء داخل الهيكل، ورفع وتوزيع شيت Excel.',
      addClient: 'عميل جديد',
      importExcel: 'رفع وتوزيع Excel',
      downloadTemplate: 'تحميل نموذج العملاء Excel',
      exportCsv: 'تصدير CSV',
      searchPlaceholder: 'بحث بالاسم أو المشروع أو الهاتف...',
      allStages: 'كل المراحل',
      allReps: 'كل المسؤولين',
      reassignSelected: 'تحويل المحدد',
      colClient: 'العميل',
      colPhone: 'رقم الهاتف',
      colSector: 'النشاط',
      colBudget: 'الميزانية',
      colStage: 'المرحلة',
      colOwner: 'المسؤول',
      colNextFollowup: 'المتابعة القادمة',
      colActions: 'إجراء',
      phoneHidden: 'مخفي (حسب الصلاحية)',
      duplicatePhone: 'رقم الهاتف مسجل بالفعل لعميل آخر.',
      importTitle: 'استيراد العملاء من Excel وتوزيعهم على المبيعات',
      importDesc: 'ارفع ملف Excel أو CSV، راجع التكرارات، ثم اختر طريقة التوزيع على فريق المبيعات.',
      distModeLabel: 'طريقة التوزيع على قسم المبيعات',
      distRoundRobin: 'توزيع تلقائي بالتساوي (Round-Robin) على الموظفين المختارين',
      distSingleRep: 'إسناد جميع العملاء لمسؤول واحد',
      distFromSheet: 'الالتزام بعمود "المسؤول" من شيت الإكسيل',
      selectRepsLabel: 'اختر موظفي/مديري المبيعات للتوزيع عليهم',
      confirmImport: 'اعتماد الرفع والتوزيع',
      emptyTitle: 'لا يوجد عملاء في هذا النطاق',
      emptyDesc: 'أضف عميلاً جديداً أو استورد قائمة عملاء عبر شيت Excel.',
    },
    marketing: {
      title: 'إدارة التسويق والحملات الإعلانية',
      subtitle: 'تتبع ميزانيات الحملات، تكلفة العميل (CPL)، العائد على الإنفاق، والتوزيع التلقائي للعملاء الواردين.',
      addCampaign: 'حملة إعلانية جديدة',
      captureLeadBtn: 'استقبال عميل وتوزيع آلي',
      totalBudget: 'إجمالي ميزانية الحملات',
      totalLeads: 'إجمالي العملاء (Leads)',
      avgCpl: 'متوسط تكلفة العميل (CPL)',
      conversionRate: 'نسبة التحويل لتعاقد',
      channelCol: 'القناة',
      budgetCol: 'الميزانية',
      leadsCol: 'العملاء',
      contractedCol: 'تعاقدات',
      cplCol: 'تكلفة العميل',
      roiCol: 'العائد / المبيعات',
    },
    legal: {
      title: 'الشؤون القانونية وأرشيف العقود',
      subtitle: 'مراجعة واعتماد عقود البيع، متابعة مهلة الحجوزات، وأرشفة مستندات العملاء والوحدات.',
      tabContracts: 'مراجعة العقود والحجوزات',
      tabVault: 'أرشيف المستندات القانونية',
      uploadDoc: 'إضافة مستند',
      approveContract: 'اعتماد قانوني',
      totalContracts: 'إجمالي العقود',
      pendingReview: 'بانتظار المراجعة القانونية',
      expiringReservations: 'حجوزات قريبة الانتهاء',
      verifiedDocs: 'مستندات موثقة',
    },
    accounting: {
      title: 'قسم الحسابات والمالية',
      subtitle: 'متابعة جداول الأقساط، الشيكات والبنوك، عمولات المبيعات متعددة المستويات، والخزينة.',
      tabInstallments: 'الأقساط والتحصيل',
      tabChecks: 'الشيكات والبنوك',
      tabCommissions: 'العمولات والتسويات',
      tabTreasury: 'الخزينة والمصروفات',
      totalCollected: 'إجمالي المحصّل',
      pendingInstallments: 'أقساط مستحقة / قادمة',
      overdueInstallments: 'أقساط متأخرة',
      totalCommissions: 'إجمالي العمولات',
      netTreasury: 'صافي حركة الخزينة',
      addInstallment: 'إضافة قسط',
      addCheck: 'إضافة شيك',
      addCommission: 'إضافة عمولة',
      splitCommissionBtn: 'توزيع عمولة العقد تلقائياً',
      addTransaction: 'قيد خزينة جديد',
      recordPayment: 'تسجيل تحصيل',
      approveCommission: 'اعتماد',
      markPaid: 'تم الصرف',
      syncFromContracts: 'توليد أقساط من العقود',
    },
    hr: {
      title: 'قسم الموارد البشرية والهيكل التنظيمي',
      subtitle: 'الهيكلة الوظيفية من المدير العام حتى أصغر موظف، التارجت الشهري، الحضور، الإجازات، وكشوف المرتبات.',
      tabOrgChart: 'الهيكل الوظيفي (Org Chart)',
      tabEmployees: 'دليل الموظفين',
      tabTargets: 'التارجت والأهداف (KPIs)',
      tabAttendance: 'الحضور والانصراف',
      tabLeaves: 'طلبات الإجازات',
      tabPayroll: 'المرتبات الشهرية (Payroll)',
      totalEmployees: 'إجمالي الموظفين',
      activeDepartments: 'الأقسام النشطة',
      presentToday: 'حضور اليوم',
      pendingLeaves: 'طلبات إجازة معلقة',
      checkInBtn: 'تسجيل حضور',
      checkOutBtn: 'تسجيل انصراف',
      requestLeaveBtn: 'طلب إجازة جديد',
      editEmployeeBtn: 'تعديل بيانات الموظف',
      setTargetBtn: 'تحديد تارجت شهري',
      generatePayrollBtn: 'توليد كشف مرتبات الشهر',
      directManager: 'المدير المباشر',
      subordinatesCount: 'عدد التابعين',
      approveBtn: 'موافقة',
      rejectBtn: 'رفض',
    },
    catalog: {
      title: 'شركات التطوير والمشاريع والوحدات',
      subtitle: 'إدارة المطورين والمشاريع ونظم السداد ومخزون الوحدات واستيراد Excel.',
      tabUnits: 'الوحدات والمخزون',
      tabProjects: 'المشاريع ونظم السداد',
      tabDevelopers: 'شركات التطوير',
      addDeveloper: 'إضافة مطور',
      addProject: 'إضافة مشروع',
      addUnit: 'إضافة وحدة',
      importUnits: 'استيراد وحدات Excel',
      downloadTemplate: 'تحميل نموذج الوحدات',
      searchPlaceholder: 'بحث باسم المشروع أو كود الوحدة...',
    },
    matcher: {
      title: 'مطابقة الميزانية الذكية',
      subtitle: 'ترشيح أنسب الوحدات المتاحة بناءً على مقدم العميل وأقصى قسط شهري ومدة التقسيط.',
      selectClient: 'ربط بعميل (اختياري)',
      downAvailable: 'المقدم المتاح',
      maxMonthly: 'أقصى قسط شهري',
      maxYears: 'أقل سنوات تقسيط',
      sectorFilter: 'القطاع / النوع',
      searchBtn: 'بحث ومطابقة',
      suggestToClient: 'ترشيح في ملف العميل',
    },
    payment: {
      title: 'حاسبة السداد وعروض الأسعار',
      subtitle: 'احسب جدول الأقساط التفصيلي لأي وحدة أو سعر وأصدر عرض سعر جاهز للطباعة.',
      selectUnit: 'اختر وحدة من المخزون (اختياري)',
      totalPrice: 'إجمالي السعر',
      downPct: 'المقدم %',
      deliveryPct: 'دفعة الاستلام %',
      maintenancePct: 'الصيانة %',
      discountPct: 'الخصم %',
      years: 'سنوات التقسيط',
      frequency: 'الدورية',
      printOffer: 'طباعة عرض السعر',
    },
    roi: {
      title: 'حاسبة الاستثمار و ROI والخروج الآمن',
      subtitle: 'نمذجة التدفقات النقدية، تغطية الإيجار بعد الاستلام، ونقطة الخروج الآمن.',
      unitPrice: 'سعر الوحدة',
      downPct: 'المقدم %',
      discountPct: 'نسبة الخصم %',
      discountMode: 'طريقة تطبيق الخصم',
      discountModeTotal: 'الخصم من إجمالي سعر الوحدة',
      discountModeAfterDown: 'الخصم بعد حساب المقدم (على المتبقي)',
      paymentStart: 'بداية سداد الأقساط',
      startImmediate: 'بعد التعاقد مباشرة',
      start6m: 'بعد 6 شهور',
      start12m: 'بعد سنة',
      startDelivery: 'بعد الاستلام',
      installmentYears: 'مدة التقسيط (سنوات)',
      monthlyRent: 'الإيجار الشهري عند الاستلام',
      postDeliveryGrowth: 'نمو قيمة الوحدة بعد الاستلام',
      deliveryYears: 'موعد الاستلام (سنوات)',
      exitCostPct: 'تكاليف الخروج / البيع %',
      exitYear: 'سنة الخروج المختارة',
      tabAnalysis: 'تحليل التدفقات والإيجار',
      tabExit: 'الخروج الآمن و ROI',
      printReportBtn: 'طباعة / PDF',
      downloadHtmlBtn: 'حفظ HTML',
      contractualPrice: 'السعر التعاقدي بعد الخصم',
      downPaymentValue: 'قيمة المقدم',
      monthlyInstallment: 'القسط الشهري',
      totalInstallments: 'إجمالي الأقساط',
      totalRentCollected: 'إجمالي الإيجار المحصل',
      rentUsedForInstallments: 'الإيجار المغطي للأقساط',
      netOutOfPocket: 'صافي المدفوع من العميل',
      outOfPocketPct: 'نسبته من السعر التعاقدي',
      deliveryValue: 'قيمة الوحدة عند الاستلام',
      finalValue: 'قيمة الوحدة عند آخر قسط',
      breakEvenPrice: 'نقطة التعادل الاقتصادية',
      safeExitPrice: 'سعر الخروج الآمن الحقيقي',
      buyerCashRequired: 'الكاش المطلوب من المشتري',
      remainingDebt: 'الأقساط المتبقية',
      expectedMarketValue: 'القيمة السوقية المتوقعة',
      netSaleProceeds: 'صافي متحصل البيع',
      expectedNetProfit: 'صافي الربح المتوقع',
      roiOnCapital: 'ROI على رأس المال الفعلي',
      equityBeforeCosts: 'Equity قبل تكاليف البيع',
      yearCol: 'السنة',
      installmentsCol: 'الأقساط السنوية',
      rentCol: 'الإيجار السنوي',
      pocketCol: 'من جيب العميل',
      coverageCol: 'تغطية القسط',
      unitValueCol: 'قيمة الوحدة',
      remainingCol: 'الرصيد المتبقي',
      cumRentCol: 'الإيجار التراكمي',
      cashPaidCol: 'المدفوع التراكمي',
      netProfitCol: 'صافي الربح',
      disclaimer:
        'تنويه: نسب نمو القيمة (13% قبل الاستلام، والمختارة بعده) ونمو الإيجار (10% سنوياً) سيناريوهات تقديرية وفق المدخلات.',
    },
    compare: {
      title: 'مقارنة المشاريع',
      subtitle: 'قارن حتى 3 مشاريع جنباً إلى جنب في الأسعار، التنفيذ، نظم السداد، والمميزات.',
    },
    reports: {
      title: 'مركز التقارير الشامل لجميع الأقسام',
      subtitle: 'تقارير تفصيلية منفصلة لكل إدارة، فلاتر زمنية، وتصدير Excel متعدد الشيتات أو طباعة A4.',
      tabExecutive: 'الملخص التنفيذي',
      tabSales: 'المبيعات والعملاء',
      tabCatalog: 'المخزون والمشاريع',
      tabAccounting: 'الحسابات والمالية',
      tabHr: 'الموارد البشرية والرواتب',
      tabMarketing: 'التسويق والحملات',
      tabLegal: 'القانونية والعقود',
      tabAudit: 'التدقيق والرقابة',
      exportSectionExcel: 'تصدير القسم Excel',
      exportFullExcel: 'تصدير كل الأقسام (ملف شامل)',
      exportCsv: 'تصدير CSV',
      printReport: 'طباعة / PDF',
      fromDate: 'من تاريخ',
      toDate: 'إلى تاريخ',
      presetAll: 'كل الفترات',
      presetThisMonth: 'هذا الشهر',
      presetLastMonth: 'الشهر الماضي',
      presetQuarter: 'آخر 90 يوم',
      presetYear: 'السنة الحالية',
    },
    admin: {
      teamTitle: 'الموظفون والصلاحيات والهيكل',
      teamSubtitle: 'تعيين القسم، الدرجة الوظيفية، المدير المباشر، والصلاحيات الدقيقة لكل موظف.',
      newUserBtn: 'إضافة موظف / مستخدم',
      auditTitle: 'سجل التدقيق والعمليات',
      auditSubtitle: 'توثيق جميع عمليات التعديل والتحويل والاستيراد والاعتماد.',
      settingsTitle: 'إعدادات الهوية والترقية',
      settingsSubtitle: 'تخصيص اسم وشعار الشركة وتنزيل سكريبت ترقية قاعدة البيانات للأقسام الجديدة.',
      sqlUpgradeBtn: 'سكريبت ترقية قاعدة البيانات (SQL)',
    },
    preferences: {
      title: 'اللغة وتفضيلات العرض',
      subtitle: 'التبديل الفوري بين العربية والإنجليزية وضبط تنسيق الأرقام.',
      languageSectionTitle: 'لغة الواجهة واتجاه المستند',
      languageSectionDesc: 'يتم تحديث جميع الشاشات والجداول واتجاه العرض فوراً.',
      arabicTitle: 'العربية',
      arabicDesc: 'واجهة عربية كاملة من اليمين إلى اليسار (RTL)',
      englishTitle: 'English',
      englishDesc: 'Full English interface Left-to-Right (LTR)',
      numeralSectionTitle: 'تنسيق الأرقام',
      numeralSectionDesc: 'اختر شكل عرض الأرقام في المؤشرات والجداول.',
      westernDigits: 'أرقام قياسية (1234)',
      arabicDigits: 'أرقام عربية شرقية (١٢٣٤)',
      savedNotice: 'يتم حفظ التفضيلات تلقائياً.',
    },
    common: {
      save: 'حفظ',
      cancel: 'إلغاء',
      close: 'إغلاق',
      edit: 'تعديل',
      delete: 'حذف',
      loading: 'جاري التحميل...',
      egp: 'ج.م',
      sqm: 'م²',
      years: 'سنوات',
      noPermission: 'ليس لديك صلاحية للوصول إلى هذا القسم.',
      all: 'الكل',
    },
  },
  en: {
    auth: {
      subtitle: 'BS Trade Enterprise — Unified Sales, Accounting & HR Platform.',
      emailPlaceholder: 'Email Address',
      passwordPlaceholder: 'Password',
      signIn: 'Sign In',
      signingIn: 'Signing in...',
      invalidCredentials: 'Invalid email or password.',
      inactiveProfile: 'Account is inactive — contact system administrator.',
    },
    nav: {
      home: 'Command Center',
      salesGroup: 'Sales & CRM',
      clients: 'Clients & Follow-ups',
      matcher: 'Smart Budget Matcher',
      catalogGroup: 'Catalog & Sales Tools',
      catalog: 'Developers, Projects & Units',
      payment: 'Payment Calculator & Offers',
      roi: 'ROI & Safe Exit',
      compare: 'Compare Projects',
      departmentsGroup: 'Company Departments',
      marketing: 'Marketing & Campaigns',
      legal: 'Legal & Document Vault',
      accounting: 'Accounting & Finance',
      hr: 'HR & Org Hierarchy',
      reports: 'Executive Reports',
      adminGroup: 'Admin & Security',
      team: 'Team & Permissions',
      audit: 'Audit Log',
      settings: 'Branding & Upgrade',
      preferences: 'Language & Display',
      signOut: 'Sign Out',
    },
    topbar: {
      workspace: 'Workspace',
      searchPlaceholder: 'Quick search client, unit, or employee...',
      newClient: 'New Client',
      notificationsTitle: 'Notifications & Delay Escalations',
      escalationsTitle: 'Overdue Escalations (> 1 Hour)',
      noNotifications: 'No unread notifications.',
      markAllRead: 'Mark all read',
      openMenu: 'Open menu',
      closeMenu: 'Close menu',
      languageLabel: 'Language',
    },
    home: {
      welcome: 'Welcome,',
      subtitle: 'Role-scoped operational overview across your hierarchy and departments.',
      scopeLabel: 'Active Visibility Scope',
      escalationsTitle: 'Follow-up Delay & Escalation Center',
      escalationsSub: 'Alerts trigger immediately for the rep and escalate to their direct manager after 60 minutes.',
      noEscalations: 'No overdue follow-ups in your scope.',
      dueTodayTitle: 'Due Today & Upcoming Follow-ups',
      pipelineTitle: 'Pipeline Distribution',
      targetProgressTitle: 'Monthly Target Achievement',
      kpis: {
        visibleClients: 'Visible Clients',
        overdueAlerts: 'Overdue Follow-ups',
        escalatedToManager: 'Manager Escalations (>1h)',
        availableUnits: 'Available Units',
        contractsValue: 'Contracted Value',
      },
    },
    clients: {
      title: 'Clients & Follow-Up CRM',
      subtitle: 'Hierarchy visibility, permission-gated phone access, team reassignments, and Excel bulk distribution.',
      addClient: 'New Client',
      importExcel: 'Import & Distribute Excel',
      downloadTemplate: 'Download Clients Excel',
      exportCsv: 'Export CSV',
      searchPlaceholder: 'Search by name, project, or phone...',
      allStages: 'All Stages',
      allReps: 'All Owners',
      reassignSelected: 'Reassign Selected',
      colClient: 'Client',
      colPhone: 'Phone',
      colSector: 'Sector',
      colBudget: 'Budget',
      colStage: 'Stage',
      colOwner: 'Owner',
      colNextFollowup: 'Next Follow-up',
      colActions: 'Actions',
      phoneHidden: 'Masked (No permission)',
      duplicatePhone: 'Phone number already exists for another client.',
      importTitle: 'Bulk Import & Distribute Clients',
      importDesc: 'Upload Excel or CSV, review duplicates, and distribute leads across the sales team.',
      distModeLabel: 'Sales Distribution Mode',
      distRoundRobin: 'Auto Round-Robin across selected sales reps',
      distSingleRep: 'Assign all imported clients to a single owner',
      distFromSheet: 'Use owner column from the uploaded sheet',
      selectRepsLabel: 'Select target sales reps / managers',
      confirmImport: 'Import & Distribute',
      emptyTitle: 'No clients in your scope',
      emptyDesc: 'Add a client or bulk import from an Excel template.',
    },
    marketing: {
      title: 'Marketing & Campaigns Attribution',
      subtitle: 'Track campaign budgets, cost per lead (CPL), conversion ROI, and instant auto-routing.',
      addCampaign: 'New Campaign',
      captureLeadBtn: 'Capture & Auto-Route Lead',
      totalBudget: 'Total Campaigns Budget',
      totalLeads: 'Attributed Leads',
      avgCpl: 'Average Cost / Lead (CPL)',
      conversionRate: 'Lead-to-Deal Conversion',
      channelCol: 'Channel',
      budgetCol: 'Budget',
      leadsCol: 'Leads',
      contractedCol: 'Deals',
      cplCol: 'CPL',
      roiCol: 'Revenue',
    },
    legal: {
      title: 'Legal & Contracts Vault',
      subtitle: 'Contract legal review, reservation expiry tracking, and verified document archive.',
      tabContracts: 'Contracts & Reservations',
      tabVault: 'Document Vault',
      uploadDoc: 'Add Document',
      approveContract: 'Legal Approve',
      totalContracts: 'Total Contracts',
      pendingReview: 'Pending Legal Review',
      expiringReservations: 'Expiring Reservations',
      verifiedDocs: 'Verified Documents',
    },
    accounting: {
      title: 'Accounting & Finance Department',
      subtitle: 'Installment ledgers, checks & banks, multi-tier sales commissions, and treasury cashflow.',
      tabInstallments: 'Installments & Collections',
      tabChecks: 'Checks & Banks',
      tabCommissions: 'Commissions',
      tabTreasury: 'Treasury & Expenses',
      totalCollected: 'Total Collected',
      pendingInstallments: 'Pending Installments',
      overdueInstallments: 'Overdue Installments',
      totalCommissions: 'Total Commissions',
      netTreasury: 'Net Treasury',
      addInstallment: 'Add Installment',
      addCheck: 'Add Check',
      addCommission: 'Add Commission',
      splitCommissionBtn: 'Auto-Split Contract Commission',
      addTransaction: 'New Treasury Entry',
      recordPayment: 'Record Payment',
      approveCommission: 'Approve',
      markPaid: 'Mark Paid',
      syncFromContracts: 'Generate from Contracts',
    },
    hr: {
      title: 'HR, Org Hierarchy & Payroll',
      subtitle: 'Reporting tree, employee profiles, sales targets, attendance, leaves, and monthly payroll.',
      tabOrgChart: 'Org Hierarchy Chart',
      tabEmployees: 'Employees Directory',
      tabTargets: 'Sales Targets (KPIs)',
      tabAttendance: 'Attendance Log',
      tabLeaves: 'Leave Requests',
      tabPayroll: 'Monthly Payroll',
      totalEmployees: 'Total Employees',
      activeDepartments: 'Departments',
      presentToday: 'Present Today',
      pendingLeaves: 'Pending Leaves',
      checkInBtn: 'Check In',
      checkOutBtn: 'Check Out',
      requestLeaveBtn: 'Request Leave',
      editEmployeeBtn: 'Edit Employee',
      setTargetBtn: 'Set Monthly Target',
      generatePayrollBtn: 'Generate Monthly Payroll',
      directManager: 'Direct Manager',
      subordinatesCount: 'Reports',
      approveBtn: 'Approve',
      rejectBtn: 'Reject',
    },
    catalog: {
      title: 'Developers, Projects & Inventory',
      subtitle: 'Manage developers, projects, payment plans, units inventory, and Excel imports.',
      tabUnits: 'Units Inventory',
      tabProjects: 'Projects & Payment Plans',
      tabDevelopers: 'Developers',
      addDeveloper: 'Add Developer',
      addProject: 'Add Project',
      addUnit: 'Add Unit',
      importUnits: 'Import Units Excel',
      downloadTemplate: 'Download Units Template',
      searchPlaceholder: 'Search by project or unit code...',
    },
    matcher: {
      title: 'Smart Budget Matcher',
      subtitle: 'Match available inventory against buyer down payment, monthly capacity, and term.',
      selectClient: 'Link to Client (Optional)',
      downAvailable: 'Available Down Payment',
      maxMonthly: 'Max Monthly Installment',
      maxYears: 'Min Payment Years',
      sectorFilter: 'Sector / Type',
      searchBtn: 'Find Matches',
      suggestToClient: 'Suggest to Client',
    },
    payment: {
      title: 'Payment Calculator & Price Offers',
      subtitle: 'Generate exact installment schedules and printable customer price offers.',
      selectUnit: 'Select Inventory Unit (Optional)',
      totalPrice: 'Total Price',
      downPct: 'Down %',
      deliveryPct: 'Delivery %',
      maintenancePct: 'Maintenance %',
      discountPct: 'Discount %',
      years: 'Years',
      frequency: 'Frequency',
      printOffer: 'Print Price Offer',
    },
    roi: {
      title: 'Investment, Rental, ROI & Safe Exit Calculator',
      subtitle: 'Model cashflows, post-delivery rent coverage, and true safe exit price.',
      unitPrice: 'Unit Price',
      downPct: 'Down Payment %',
      discountPct: 'Discount %',
      discountMode: 'Discount Mode',
      discountModeTotal: 'Discount on total unit price',
      discountModeAfterDown: 'Discount after down payment',
      paymentStart: 'Payment Start',
      startImmediate: 'Immediately',
      start6m: 'After 6 months',
      start12m: 'After 12 months',
      startDelivery: 'After delivery',
      installmentYears: 'Installment Years',
      monthlyRent: 'Monthly Rent at Delivery',
      postDeliveryGrowth: 'Post-Delivery Growth',
      deliveryYears: 'Delivery Years',
      exitCostPct: 'Exit Costs %',
      exitYear: 'Target Exit Year',
      tabAnalysis: 'Cashflow & Rental',
      tabExit: 'Safe Exit & ROI',
      printReportBtn: 'Print / PDF',
      downloadHtmlBtn: 'Download HTML',
      contractualPrice: 'Contractual Net Price',
      downPaymentValue: 'Down Payment',
      monthlyInstallment: 'Monthly Installment',
      totalInstallments: 'Total Installments',
      totalRentCollected: 'Total Rent Collected',
      rentUsedForInstallments: 'Rent Covering Installments',
      netOutOfPocket: 'Net Out-of-Pocket',
      outOfPocketPct: '% of Contractual Price',
      deliveryValue: 'Delivery Value',
      finalValue: 'Final Value',
      breakEvenPrice: 'Economic Breakeven',
      safeExitPrice: 'Safe Exit Price',
      buyerCashRequired: 'Buyer Cash Required',
      remainingDebt: 'Remaining Debt',
      expectedMarketValue: 'Expected Market Value',
      netSaleProceeds: 'Net Sale Proceeds',
      expectedNetProfit: 'Expected Net Profit',
      roiOnCapital: 'ROI on Paid Capital',
      equityBeforeCosts: 'Equity Before Costs',
      yearCol: 'Year',
      installmentsCol: 'Installments',
      rentCol: 'Annual Rent',
      pocketCol: 'Out of Pocket',
      coverageCol: 'Rent Coverage',
      unitValueCol: 'Unit Value',
      remainingCol: 'Remaining',
      cumRentCol: 'Cum. Rent',
      cashPaidCol: 'Cash Paid',
      netProfitCol: 'Net Profit',
      disclaimer:
        'Note: Appreciation and rental growth scenarios are estimates based on selected inputs.',
    },
    compare: {
      title: 'Compare Projects',
      subtitle: 'Compare up to 3 projects side-by-side on pricing, construction, and payment terms.',
    },
    reports: {
      title: 'Enterprise Department Reporting Center',
      subtitle: 'Dedicated reports for every company department with date filtering, multi-sheet Excel export, and A4 print.',
      tabExecutive: 'Executive Summary',
      tabSales: 'Sales & CRM',
      tabCatalog: 'Inventory & Projects',
      tabAccounting: 'Accounting & Finance',
      tabHr: 'HR & Payroll',
      tabMarketing: 'Marketing & ROI',
      tabLegal: 'Legal & Contracts',
      tabAudit: 'Audit & Compliance',
      exportSectionExcel: 'Export Dept Excel',
      exportFullExcel: 'Export Master Workbook',
      exportCsv: 'Export CSV',
      printReport: 'Print / PDF',
      fromDate: 'From',
      toDate: 'To',
      presetAll: 'All Time',
      presetThisMonth: 'This Month',
      presetLastMonth: 'Last Month',
      presetQuarter: 'Last 90 Days',
      presetYear: 'This Year',
    },
    admin: {
      teamTitle: 'Users, Hierarchy & Permissions',
      teamSubtitle: 'Assign department, job grade, direct manager, and granular permissions per employee.',
      newUserBtn: 'Add Employee / User',
      auditTitle: 'Audit Log',
      auditSubtitle: 'Track system mutations, lead transfers, imports, and financial approvals.',
      settingsTitle: 'Branding & System Upgrade',
      settingsSubtitle: 'Customize company branding and download the Enterprise SQL migration script.',
      sqlUpgradeBtn: 'Enterprise SQL Upgrade Script',
    },
    preferences: {
      title: 'Language & Display Preferences',
      subtitle: 'Switch between Arabic and English and configure numeral display.',
      languageSectionTitle: 'Interface Language & Direction',
      languageSectionDesc: 'All menus, tables, forms, and layouts update immediately.',
      arabicTitle: 'العربية',
      arabicDesc: 'Full Arabic Right-to-Left (RTL) workspace',
      englishTitle: 'English',
      englishDesc: 'Full English Left-to-Right (LTR) workspace',
      numeralSectionTitle: 'Numeral System',
      numeralSectionDesc: 'Choose numeral formatting in tables and KPIs.',
      westernDigits: 'Standard Digits (1234)',
      arabicDigits: 'Eastern Arabic Digits (١٢٣٤)',
      savedNotice: 'Preferences save automatically.',
    },
    common: {
      save: 'Save',
      cancel: 'Cancel',
      close: 'Close',
      edit: 'Edit',
      delete: 'Delete',
      loading: 'Loading...',
      egp: 'EGP',
      sqm: 'm²',
      years: 'yrs',
      noPermission: 'You do not have permission to access this module.',
      all: 'All',
    },
  },
};
