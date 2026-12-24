from fastapi import APIRouter, Query

router = APIRouter(prefix="/hospitals", tags=["hospitals"])


@router.get("")
async def list_hospitals(
    lat: float | None = Query(default=None, ge=-90, le=90),
    lng: float | None = Query(default=None, ge=-180, le=180),
    radius_km: float = Query(default=15.0, gt=0, le=200),
):
    """
    Placeholder for PostGIS ST_DWithin query:
    SELECT id, name, city, address,
           ST_Distance(location, ST_MakePoint(:lng, :lat)::geography) / 1000 AS distance_km
    FROM hospitals
    WHERE verified = TRUE
      AND ST_DWithin(location, ST_MakePoint(:lng, :lat)::geography, :radius_km * 1000)
    ORDER BY distance_km ASC;
    """
    return {
        "items": [],
        "query": {"lat": lat, "lng": lng, "radius_km": radius_km},
        "note": "Connect DATABASE_URL (PostgreSQL + PostGIS) to query live hospitals.",
    }
