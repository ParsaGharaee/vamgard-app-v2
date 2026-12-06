// هزینه‌ی استعلام جزئیات هر پلاک (تومان)
// TODO(backend): اگر قیمت از سرور می‌آید، اینجا جایگزین شود
export const VEHICLE_DETAIL_PRICE = 75_000;

// پاسخ خام سرویس جزئیات خودرو
export type VehicleDetailResponse = {
  responseCode: string;
  trackId: string;
  result: {
    axelNo: string;
    wheelNo: string;
    capacity: string;
    cylinderNo: string;
    mainColor: string;
    insuranceCompanyTitle: string;
    systemByInsuranceCompany: string;
    tipByInsuranceCompany: string;
    chassisNumber: string;
    engineNumber: string;
    vin: string;
  };
  status: string;
};

// آنچه در UI استفاده می‌شود: همان result به‌علاوه‌ی کد پیگیری
export type VehicleDetail = VehicleDetailResponse["result"] & {
  trackId: string;
};

export const toVehicleDetail = (r: VehicleDetailResponse): VehicleDetail => ({
  ...r.result,
  trackId: r.trackId,
});

/* ---------- ابزارهای نمایش ---------- */

export const faDigits = (s: string | number) =>
  String(s).replace(/\d/g, (d) => "۰۱۲۳۴۵۶۷۸۹"[Number(d)]);

// پاسخ سرویس‌ها گاهی «ي» و «ك» عربی دارد
export const fixFa = (s: string) => s.replace(/ي/g, "ی").replace(/ك/g, "ک");

export function formatDateTime(value: string | number | Date) {
  const d = new Date(value);
  const tz = "Asia/Tehran";
  return {
    date: new Intl.DateTimeFormat("fa-IR-u-ca-persian", {
      timeZone: tz,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    }).format(d),
    time: new Intl.DateTimeFormat("fa-IR", {
      timeZone: tz,
      hour: "2-digit",
      minute: "2-digit",
      hour12: false,
    }).format(d),
  };
}

/* ---------- داده‌ی نمونه (فقط برای mockApi) ---------- */

const fakeResponses: VehicleDetailResponse[] = [
  {
    responseCode: "FN-VHSB-20000300000",
    trackId: "1c7-253f-486f-2f1b8",
    result: {
      axelNo: "2",
      wheelNo: "4",
      capacity: "جمعا 5 نفر",
      cylinderNo: "4",
      mainColor: "سفيد",
      insuranceCompanyTitle: "بیمه آرمان",
      systemByInsuranceCompany: "سايپا",
      tipByInsuranceCompany: "ساينا",
      chassisNumber: "NAS851100N5000587",
      engineNumber: "M15/9002809",
      vin: "NAS800100N5700087",
    },
    status: "DONE",
  },
  {
    responseCode: "FN-VHSB-20000300000",
    trackId: "9a2-77b1-41c8-5d0e3",
    result: {
      axelNo: "2",
      wheelNo: "4",
      capacity: "جمعا 5 نفر",
      cylinderNo: "4",
      mainColor: "نقره‌ای",
      insuranceCompanyTitle: "بیمه ایران",
      systemByInsuranceCompany: "ایران خودرو",
      tipByInsuranceCompany: "دنا پلاس",
      chassisNumber: "NAAN01CE5NH402715",
      engineNumber: "14891053291",
      vin: "NAAN01CE5NH402715",
    },
    status: "DONE",
  },
  {
    responseCode: "FN-VHSB-20000300000",
    trackId: "e04-61cd-4a17-b93f7",
    result: {
      axelNo: "2",
      wheelNo: "4",
      capacity: "جمعا 4 نفر",
      cylinderNo: "3",
      mainColor: "مشكي",
      insuranceCompanyTitle: "بیمه دانا",
      systemByInsuranceCompany: "پژو",
      tipByInsuranceCompany: "206 تیپ 2",
      chassisNumber: "NAAP03E41MJ215384",
      engineNumber: "163B0021377",
      vin: "NAAP03E41MJ215384",
    },
    status: "DONE",
  },
];

// یکی از پاسخ‌های نمونه (به ترتیب می‌چرخد)
export const fakeVehicleDetail = (index: number): VehicleDetail =>
  toVehicleDetail(fakeResponses[index % fakeResponses.length]);
