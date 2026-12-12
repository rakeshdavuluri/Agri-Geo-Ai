from pystac_client import Client


catalog = Client.open(
    "https://planetarycomputer.microsoft.com/api/stac/v1"
)


search = catalog.search(
    collections=["sentinel-2-l2a"],
    bbox=[
        79.1288,
        18.4386,
        79.1388,
        18.4486
    ],
    datetime="2026-08-01/2026-10-01",
    query={
        "eo:cloud_cover": {
            "lt": 30
        }
    },
    limit=3
)


items = list(search.items())


print("Images found:", len(items))


for item in items:
    print("----------------")
    print(item.id)
    print(item.datetime)