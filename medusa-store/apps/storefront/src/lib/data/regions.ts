"use server"

import { sdk } from "@lib/config"
import { HttpTypes } from "@medusajs/types"
import { getCacheOptions } from "./cookies"

export const listRegions = async () => {
  const next = {
    ...(await getCacheOptions("regions")),
  }

  return await sdk.client
    .fetch<{ regions: HttpTypes.StoreRegion[] }>(`/store/regions`, {
      method: "GET",
      next,
      cache: "force-cache",
    })
    .then(({ regions }) => regions)
}

export const retrieveRegion = async (id: string) => {
  const next = {
    ...(await getCacheOptions(["regions", id].join("-"))),
  }

  return await sdk.client
    .fetch<{ region: HttpTypes.StoreRegion }>(`/store/regions/${id}`, {
      method: "GET",
      next,
      cache: "force-cache",
    })
    .then(({ region }) => region)
}

const regionMap = new Map<string, HttpTypes.StoreRegion>()

export const getRegion = async (countryCode: string) => {
  console.log("[getRegion] countryCode:", countryCode)
  console.log("[getRegion] cache:", [...regionMap.keys()])

  if (regionMap.has(countryCode)) {
    console.log("[getRegion] encontrado en cache")
    return regionMap.get(countryCode)
  }

  console.log("[getRegion] consultando regiones...")
  const regions = await listRegions()

  console.log("[getRegion] regiones recibidas:", regions?.map((r) => ({
    id: r.id,
    name: r.name,
    countries: r.countries?.map((c) => c.iso_2),
  })))

  if (!regions) {
    console.log("[getRegion] no se recibieron regiones")
    return null
  }

  regions.forEach((region) => {
    region.countries?.forEach((c) => {
      regionMap.set(c?.iso_2 ?? "", region)
    })
  })

  const region = regionMap.get(countryCode)

  console.log("[getRegion] resultado:", region?.id ?? null)

  return region
}
