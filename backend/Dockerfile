FROM mcr.microsoft.com/dotnet/sdk:8.0

WORKDIR /App

COPY . ./

# Install dependencies
RUN --mount=type=cache,target=/root/.nuget/packages \
    --mount=type=cache,target=/root/.nuget/fallbackpackages \
    dotnet restore

# Install the entity framework tools
RUN --mount=type=cache,target=/root/.nuget/packages \
    --mount=type=cache,target=/root/.nuget/fallbackpackages \
    dotnet tool install --global dotnet-ef

# Add dotnet tools to the PATH
ENV PATH="${PATH}:/root/.dotnet/tools"

# Build and publish a release
RUN --mount=type=cache,target=/root/.nuget/packages \
    --mount=type=cache,target=/root/.nuget/fallbackpackages \
    dotnet publish -o out

# The entrypoint script run the DB migrations and then starts the application
ENTRYPOINT ["./entrypoint.sh"]
