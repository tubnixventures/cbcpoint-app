import rawAdmin from './kenya-admin.json'

export interface KenyaConstituency {
  name: string
  wards: string[]
}

export interface KenyaCounty {
  code: number
  name: string
  constituencies: KenyaConstituency[]
}

export interface KenyaRegion {
  name: string
  counties: KenyaCounty[]
}

export interface KenyaAdminData {
  regions: KenyaRegion[]
}

export interface KenyaLocationValue {
  region?: string
  county?: string
  constituency?: string
  ward?: string
  village?: string
}

export const kenyaAdminData = rawAdmin as KenyaAdminData

export function getRegions(): string[] {
  return kenyaAdminData.regions.map((r) => r.name)
}

export function getCountiesForRegion(regionName?: string): KenyaCounty[] {
  if (!regionName) return []
  const r = kenyaAdminData.regions.find((item) => item.name === regionName)
  return r ? r.counties : []
}

export function getAllCounties(): KenyaCounty[] {
  return kenyaAdminData.regions.flatMap((r) => r.counties)
}

export function findRegionForCounty(countyName?: string): string {
  if (!countyName) return ''
  const region = kenyaAdminData.regions.find((r) => r.counties.some((c) => c.name === countyName))
  return region?.name ?? ''
}

export function getConstituenciesForCounty(countyName?: string, regionName?: string): KenyaConstituency[] {
  if (!countyName) return []
  const counties = regionName ? getCountiesForRegion(regionName) : getAllCounties()
  const county = counties.find((c) => c.name === countyName)
  return county ? county.constituencies : []
}

export function getWardsForConstituency(
  constituencyName?: string,
  countyName?: string,
  regionName?: string,
): string[] {
  if (!constituencyName || !countyName) return []
  const constituencies = getConstituenciesForCounty(countyName, regionName)
  const con = constituencies.find((c) => c.name === constituencyName)
  return con ? con.wards : []
}

export interface LocationValidationError {
  field: 'region' | 'county' | 'constituency' | 'ward' | 'village'
  message: string
}

export function validateKenyaLocation(
  loc: KenyaLocationValue,
  opts: { requireAll?: boolean; requireVillage?: boolean } = {},
): LocationValidationError[] {
  const errors: LocationValidationError[] = []
  const region = (loc.region ?? '').trim()
  const county = (loc.county ?? '').trim()
  const constituency = (loc.constituency ?? '').trim()
  const ward = (loc.ward ?? '').trim()
  const village = (loc.village ?? '').trim()

  if (opts.requireAll && !region) {
    errors.push({ field: 'region', message: 'Select a region' })
  }
  const regionObj = region ? kenyaAdminData.regions.find((r) => r.name === region) : undefined
  if (region && !regionObj) {
    errors.push({ field: 'region', message: 'Select a valid Kenyan region' })
  }

  if (opts.requireAll && !county) {
    errors.push({ field: 'county', message: 'Select a county' })
  }
  const countyPool = regionObj ? regionObj.counties : getAllCounties()
  const countyObj = county ? countyPool.find((c) => c.name === county) : undefined
  if (county && !countyObj) {
    errors.push({
      field: 'county',
      message: regionObj ? `County does not belong to ${regionObj.name} region` : 'Select a valid Kenyan county',
    })
  }

  if (opts.requireAll && !constituency) {
    errors.push({ field: 'constituency', message: 'Select a constituency' })
  }
  const conObj = constituency && countyObj
    ? countyObj.constituencies.find((c) => c.name === constituency)
    : undefined
  if (constituency && !conObj) {
    errors.push({
      field: 'constituency',
      message: countyObj ? `Constituency does not belong to ${countyObj.name} county` : 'Select a valid constituency',
    })
  }

  if (opts.requireAll && !ward) {
    errors.push({ field: 'ward', message: 'Select a ward' })
  }
  if (ward && (!conObj || !conObj.wards.includes(ward))) {
    errors.push({
      field: 'ward',
      message: conObj ? `Ward does not belong to ${conObj.name} constituency` : 'Select a valid ward',
    })
  }

  if (opts.requireVillage && village.length < 2) {
    errors.push({
      field: 'village',
      message: 'Village is required for learner safety and traceability',
    })
  }

  return errors
}
