#!/bin/env -S bash -ex

dotnet ef database update

exec dotnet out/BLMapServer.dll "$@"
