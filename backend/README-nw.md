# Placement map

## Install

Needs `dotnet` and its SDK v8.

Using `dotnet-install.sh` from https://dotnet.microsoft.com/en-us/download/dotnet/scripts :
`./dotnet-install.sh --version 7.0.410`

<!-- Install the entity framework tools:
`dotnet tool install dotnet-ef --version 7.0.3`

Run migrations to set up the database: -->

Install dependencies:
`dotnet restore`

## Local dev

`dotnet run`

To disable HTTPS: comment `app.UseHttpsRedirection();`
