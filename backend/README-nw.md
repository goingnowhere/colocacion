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

To disable HTTPS: comment `app.UseHttpsRedirection();`

## Publish

`dotnet publish`

The database file path can be configured using the environment variable `DATABASE_FILEPATH`
