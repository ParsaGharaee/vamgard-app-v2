// داده‌ی نمونه (همان ریسپانس‌های سرویس)؛ بعداً با پاسخ واقعی API جایگزین شود
export const mockReport = {
  // چک برگشتی
  backCheques: {
    status: "DONE",
    result: {
      nid: "0012345678",
      name: "سپهر صبور",
      chequeList: [
        {
          accountNumber: "000000000013152586",
          amount: 900000000,
          bankCode: 17,
          backDate: "13960610",
          date: "13960310",
          dishonoringBranchName: "بانک تجارت - فخررازي",
          dishonorReason: "حساب داراي كسر موجودي است.",
          id: "090922111",
          number: "0000887329",
        },
      ],
    },
  },
  // چک در راه
  ongoingCheques: {
    status: "DONE",
    result: {
      onGoing: 180229920122,
      ownersInfo: [
        { idCode: "1234567890", idType: 2, bounced: 0, cleared: 64776521323 },
      ],
    },
  },
  // چک رفع سوءاثر شده
  clearedCheques: {
    status: "DONE",
    result: {
      chequeList: [
        {
          clearingBranchName: "شعبه مرکزی",
          clearedDate: "14030101",
          bouncedAtBranchName: "شعبه برگشت‌زننده",
          originBranchName: "شعبه افتتاح‌کننده",
          idCheque: "99881234",
          amount: "1000000",
          bouncedAmount: "500000",
          bouncedDate: "14021201",
          deadlineDate: "14021101",
          iban: "IR120170000000100123456001",
          chequeSerialNumber: "0012345678",
        },
      ],
    },
  },
  // ضمانت‌ها
  guarantees: {
    status: "DONE",
    result: {
      debtorList: [
        {
          debtorFirstName: "اکبر",
          debtorLastName: "اکبری",
          totalAmount: "97488736",
          benefitAmount: "90445871",
          suspiciousAmount: "0",
          deferredAmount: "0",
          orginalAmount: "300000000",
          pastExpiredAmount: "0",
          setDate: "13980521",
          endDate: "14010621",
          guarantyPercent: "100",
          requestNumber: "2222222222222222",
          branchDescription: "بانک صادرات - شعبه شهید نامجو",
          latePenaltyAmount: "0",
        },
      ],
    },
  },
  // تسهیلات
  facilities: {
    status: "DONE",
    result: {
      facilityTotalAmount: "324921522",
      facilityDebtTotalAmount: "101017180",
      facilityPastExpiredTotalAmount: "0",
      facilityDeferredTotalAmount: "0",
      facilitySuspiciousTotalAmount: "0",
      facilityList: [
        {
          FacilityBranch: "بانک مسکن - شهیدنامجوی تهران",
          FacilityRequestNo: "0215997049192414",
          FacilityStatus: "جاری",
          FacilityAmountOrginal: "600000000",
          FacilityBenefitAmount: "752873056",
          FacilityDebtorTotalAmount: "1151155953",
          FacilityPastExpiredAmount: "0",
          FacilityDeferredAmount: "0",
          FacilitySuspiciousAmount: "0",
          FacilitySetDate: "13970430",
          FacilityEndDate: "14090430",
        },
      ],
    },
  },
  // ثنا
  sana: {
    status: "DONE",
    result: {
      registered: "true",
      message: "کدشناسایی وارد شده در قوه قضائیه (سامانه ثنا) احراز شده است.",
    },
  },
  // پلاک‌ها
  plates: {
    status: "DONE",
    result: {
      plateNumbers: [
        {
          plateNumber: "ایران ۹۹ - ۲۸۳ ن  ۸۰",
          revoked: true,
          revokedDateTime: "12/26/2018 13:23:40",
          revokedDescription: "شماره گذاري بوکان",
          serialNumber: "1010029296607",
        },
        {
          plateNumber: "ایران ۵۰ - ۱۵۹ ص  ۸۰",
          revoked: false,
          serialNumber: "10100448779921",
        },
      ],
    },
  },
  // شبکه‌های اجتماعی (فقط حساب‌هایی که خود شخص ثبت کرده است)
  socials: {
    status: "DONE",
    result: {
      accounts: {
        instagram: ["sample_shop", "sample_page"],
        telegram: ["sample_channel", "sample_support"],
        youtube: [] as string[],
        linkedin: ["sample-user"],
        website: ["example.com"],
      },
    },
  },
  // بدهی مالیاتی
  tax: {
    status: "DONE",
    result: {
      debts: [
        {
          taxYear: 1390,
          taxPeriod: 1,
          taxOffice: "463221",
          taxTypeTitle: "مالیات بر درآمد مشاغل",
          liabilityTypeTitle: "مالیات",
          liabilitySourceTitle: "بدهی ناشی از قطعی",
          amount: 7491000,
          creditAmount: 0,
          debtAmount: 7536000,
        },
      ],
    },
  },
};

export type ReportData = Partial<typeof mockReport>;
