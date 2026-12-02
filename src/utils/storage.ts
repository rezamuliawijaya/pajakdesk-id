import { createSeedData } from '../data/seedData';
import type {
  AppData,
  ArchiveDoc,
  BillingRecord,
  FakturItem,
  FakturRecord,
  Pph21Record,
  PphBadanYearData,
  PotputPasal,
  PotputRecord,
  TaxProfile,
  UmkmData,
} from '../types/tax';
import { APP_DATA_VERSION } from '../types/tax';

const STORAGE_KEY = 'pajakdesk_id_data_v2';
const LEGACY_STORAGE_KEY = 'pajakdesk_id_data_v1';

/* -------------------------------------------------------------------------- */
/* Utilitas                                                                    */
/* -------------------------------------------------------------------------- */

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function asArray<T>(value: unknown): T[] {
  return Array.isArray(value) ? (value as T[]) : [];
}

function num(value: unknown, fallback = 0): number {
  return typeof value === 'number' && Number.isFinite(value) ? value : fallback;
}

function str(value: unknown, fallback = ''): string {
  return typeof value === 'string' ? value : fallback;
}

function pasalFromObjekKey(key: string): PotputPasal {
  if (key.startsWith('PPH23')) return 'PPh 23';
  if (key.startsWith('PPH26')) return 'PPh 26';
  if (key.startsWith('PPH42')) return 'PPh 4(2)';
  if (key.startsWith('PPH22')) return 'PPh 22';
  if (key.startsWith('PPH15')) return 'PPh 15';
  return 'PPh 23';
}

/* -------------------------------------------------------------------------- */
/* Migrasi data versi 1 (skema lama) -> versi 2                                */
/* -------------------------------------------------------------------------- */

interface LegacyUnifikasiRecord {
  id: string;
  createdAt: string;
  tanggal: string;
  nomorBukti: string;
  namaLawanTransaksi: string;
  npwpNik: string;
  objekKey: string;
  objekLabel: string;
  tarif: number;
  nilaiBruto: number;
  pphDipotong: number;
  jumlahBersih: number;
}

function migrateV1(raw: Record<string, unknown>): AppData {
  const seed = createSeedData();
  const profiles = seed.profiles;
  const primaryProfileId = profiles[0].id;
  const badanProfileId = profiles[1]?.id ?? primaryProfileId;

  const legacyPph21 = asArray<Record<string, unknown>>(raw.pph21Records);
  const legacyFaktur = asArray<Record<string, unknown>>(raw.fakturRecords);
  const legacyUmkm = isRecord(raw.umkmData) ? raw.umkmData : null;
  const legacyUnifikasi = asArray<LegacyUnifikasiRecord>(raw.unifikasiRecords);

  const pph21Records: Pph21Record[] = legacyPph21.map((r, idx) => {
    const createdAt = str(r.createdAt, new Date().toISOString());
    return {
      id: str(r.id, `pph21-migrated-${idx}`),
      profileId: primaryProfileId,
      createdAt,
      skema: 'TER_BULANAN',
      namaPenerima: str(r.namaKaryawan, 'Tanpa Nama'),
      nikNpwp: str(r.nikNpwp),
      masaPajak: str(r.masaPajak, 'Januari'),
      tahun: new Date(createdAt).getFullYear() || seed.settings.tahunPajakAktif,
      ptkp: (str(r.ptkp, 'TK/0') as Pph21Record['ptkp']),
      kategoriTer: (str(r.kategoriTer, 'A') as Pph21Record['kategoriTer']),
      gajiPokok: num(r.gajiPokok),
      tunjangan: num(r.tunjangan),
      bonusThr: num(r.bonusThr),
      penghasilanBruto: num(r.penghasilanBruto),
      dasarPengenaan: num(r.penghasilanBruto),
      tarif: num(r.tarifTer),
      pph21Terutang: num(r.pph21Terutang),
    };
  });

  const fakturRecords: FakturRecord[] = legacyFaktur.map((f, idx) => {
    const items = asArray<Record<string, unknown>>(f.items).map((it, i) => ({
      id: str(it.id, `item-mig-${idx}-${i}`),
      nama: str(it.nama),
      hargaSatuan: num(it.hargaSatuan),
      kuantitas: num(it.kuantitas, 1),
      diskon: num(it.diskon),
      jenis: (str(it.jenis, 'umum') as FakturItem['jenis']),
      dpp: num(it.dpp),
      dppNilaiLain: num(it.dppNilaiLain),
      ppn: num(it.ppn),
      ppnBm: num(it.ppnBm, 0),
    }));
    return {
      id: str(f.id, `faktur-migrated-${idx}`),
      profileId: badanProfileId,
      createdAt: str(f.createdAt, new Date().toISOString()),
      jenisFaktur: 'KELUARAN',
      npwpPenjual: str(f.npwpPenjual),
      nitkuPenjual: str(f.nitkuPenjual),
      kodeTransaksi: str(f.kodeTransaksi, '01'),
      tanggalFaktur: str(f.tanggalFaktur, new Date().toISOString().slice(0, 10)),
      nomorFaktur: str(f.nomorFaktur),
      namaPembeli: str(f.namaPembeli),
      npwpPembeli: str(f.npwpPembeli),
      nitkuPembeli: str(f.nitkuPembeli),
      alamatPembeli: str(f.alamatPembeli),
      items,
      totalDpp: num(f.totalDpp),
      totalDppNilaiLain: num(f.totalDppNilaiLain),
      totalPpn: num(f.totalPpn),
      totalPpnBm: 0,
      dapatDikreditkan: false,
    };
  });

  const potputRecords: PotputRecord[] = legacyUnifikasi.map((u, idx) => ({
    id: str(u.id, `potput-migrated-${idx}`),
    profileId: primaryProfileId,
    createdAt: str(u.createdAt, new Date().toISOString()),
    tanggal: str(u.tanggal, new Date().toISOString().slice(0, 10)),
    nomorBukti: str(u.nomorBukti),
    pasal: pasalFromObjekKey(str(u.objekKey)),
    objekKey: str(u.objekKey),
    objekLabel: str(u.objekLabel),
    lawanTransaksi: str(u.namaLawanTransaksi),
    npwpNik: str(u.npwpNik),
    tarif: num(u.tarif),
    nilaiBruto: num(u.nilaiBruto),
    pphDipotong: num(u.pphDipotong),
    jumlahBersih: num(u.jumlahBersih),
    ppnTerkait: 0,
  }));

  let umkmList: UmkmData[] = seed.umkmList;
  if (legacyUmkm && isRecord(legacyUmkm.profile) && Array.isArray(legacyUmkm.months)) {
    umkmList = [
      {
        id: 'umkm-migrated-1',
        profileId: primaryProfileId,
        profile: {
          namaUsaha: str((legacyUmkm.profile as Record<string, unknown>).namaUsaha),
          npwp: str((legacyUmkm.profile as Record<string, unknown>).npwp),
          tahunPajak: num(
            (legacyUmkm.profile as Record<string, unknown>).tahunPajak,
            seed.settings.tahunPajakAktif
          ),
          jenisWp:
            str((legacyUmkm.profile as Record<string, unknown>).jenisWp, 'OP') ===
            'BADAN'
              ? 'BADAN'
              : 'OP',
        },
        months: asArray<UmkmData['months'][number]>(legacyUmkm.months),
      },
    ];
  }

  return {
    version: APP_DATA_VERSION,
    profiles,
    settings: { ...seed.settings },
    pph21Records,
    potputRecords,
    fakturRecords,
    pphBadanYears: seed.pphBadanYears,
    umkmList,
    billingRecords: seed.billingRecords,
    documents: seed.documents,
    auditLog: [],
  };
}

/* -------------------------------------------------------------------------- */
/* Normalisasi data versi 2                                                    */
/* -------------------------------------------------------------------------- */

function normalizeV2(parsed: Partial<AppData>): AppData {
  const seed = createSeedData();

  const profiles: TaxProfile[] =
    Array.isArray(parsed.profiles) && parsed.profiles.length > 0
      ? parsed.profiles
      : seed.profiles;

  const activeProfileId =
    parsed.settings?.activeProfileId &&
    profiles.some((p) => p.id === parsed.settings?.activeProfileId)
      ? parsed.settings.activeProfileId
      : profiles[0].id;

  return {
    version: APP_DATA_VERSION,
    profiles,
    settings: { ...seed.settings, ...parsed.settings, activeProfileId },
    pph21Records: asArray<Pph21Record>(parsed.pph21Records),
    potputRecords: asArray<PotputRecord>(parsed.potputRecords),
    fakturRecords: asArray<FakturRecord>(parsed.fakturRecords),
    pphBadanYears: asArray<PphBadanYearData>(parsed.pphBadanYears),
    umkmList:
      Array.isArray(parsed.umkmList) && parsed.umkmList.length > 0
        ? parsed.umkmList
        : seed.umkmList,
    billingRecords: asArray<BillingRecord>(parsed.billingRecords),
    documents: asArray<ArchiveDoc>(parsed.documents),
    auditLog: Array.isArray(parsed.auditLog) ? parsed.auditLog : [],
  };
}

/* -------------------------------------------------------------------------- */
/* API publik                                                                  */
/* -------------------------------------------------------------------------- */

function parseUnknownJson(raw: string): AppData {
  const parsed = JSON.parse(raw) as unknown;
  if (!isRecord(parsed)) {
    throw new Error('Struktur data tidak dikenali.');
  }

  // Data versi 1: tidak memiliki penanda version & memakai field lama.
  if (parsed.version === undefined || parsed.version === 1) {
    if ('pph21Records' in parsed || 'unifikasiRecords' in parsed) {
      return migrateV1(parsed);
    }
  }

  if (parsed.version === APP_DATA_VERSION) {
    return normalizeV2(parsed as Partial<AppData>);
  }

  // Versi lebih baru dari yang dikenali: tetap coba normalisasi.
  return normalizeV2(parsed as Partial<AppData>);
}

export function loadAppData(): AppData {
  try {
    const raw =
      localStorage.getItem(STORAGE_KEY) ??
      localStorage.getItem(LEGACY_STORAGE_KEY);
    if (!raw) {
      const seed = createSeedData();
      saveAppData(seed);
      return seed;
    }
    const data = parseUnknownJson(raw);
    saveAppData(data);
    localStorage.removeItem(LEGACY_STORAGE_KEY);
    return data;
  } catch {
    const seed = createSeedData();
    saveAppData(seed);
    return seed;
  }
}

/** Simpan ke localStorage; kembalikan false jika kuota/penyimpanan gagal. */
export function saveAppData(data: AppData): boolean {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    return true;
  } catch {
    return false;
  }
}

export function resetAppData(): AppData {
  const seed = createSeedData();
  saveAppData(seed);
  return seed;
}

export function parseBackupJson(jsonText: string): AppData {
  let parsed: AppData;
  try {
    parsed = parseUnknownJson(jsonText);
  } catch {
    throw new Error(
      'Format file JSON tidak valid. Pastikan file merupakan backup resmi PajakDesk ID.'
    );
  }

  if (
    !Array.isArray(parsed.pph21Records) ||
    !Array.isArray(parsed.fakturRecords) ||
    !Array.isArray(parsed.profiles)
  ) {
    throw new Error(
      'Format file JSON tidak valid. Pastikan file merupakan backup resmi PajakDesk ID.'
    );
  }

  return parsed;
}
