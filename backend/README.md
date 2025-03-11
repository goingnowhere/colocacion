# Placement map

## Install

Needs `dotnet` and its SDK v8.

Using `dotnet-install.sh` from https://dotnet.microsoft.com/en-us/download/dotnet/scripts:
`./dotnet-install.sh --version 8`

Install dependencies:
`dotnet restore`

Install the entity framework tools:
`dotnet tool install --global dotnet-ef`

Add the dotnet tools to your PATH:
`export PATH="$PATH:$HOME/.dotnet/tools/"`
(or add it to .profile so that it persists)

Run migrations to set up the database:
`dotnet ef database update`


## Local dev

`dotnet run`

## Publish

`dotnet publish`

The database file path can be configured using the environment variable `DATABASE_FILEPATH`

## Docker

### Build

```bash
docker build -t placement-map:latest .
```

### Run

The server will apply migrations on startup and create the database file if it doesn't exist. see the [entrypoint.sh](entrypoint.sh) script for more details.

```bash
docker run --rm -it \
    -p 8080:8080 \
    -e DATABASE_FILEPATH=/database/placement-map.db \
    -v ~/.cache/BLMap/dev-database:/database \
    placement-map:latest
```
