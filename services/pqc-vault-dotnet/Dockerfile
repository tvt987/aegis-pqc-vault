# syntax=docker/dockerfile:1
FROM mcr.microsoft.com/dotnet/sdk:10.0 AS build
WORKDIR /src

COPY PqcVault.sln ./
COPY src/PqcVault.Core/PqcVault.Core.csproj src/PqcVault.Core/
COPY src/PqcVault.Api/PqcVault.Api.csproj src/PqcVault.Api/
COPY tests/PqcVault.Tests/PqcVault.Tests.csproj tests/PqcVault.Tests/

RUN dotnet restore PqcVault.sln

COPY . .
RUN dotnet test PqcVault.sln -c Release --no-restore
RUN dotnet publish src/PqcVault.Api/PqcVault.Api.csproj -c Release -o /app/publish --no-restore

FROM mcr.microsoft.com/dotnet/aspnet:10.0 AS runtime
WORKDIR /app
ENV ASPNETCORE_URLS=http://+:8080
EXPOSE 8080

COPY --from=build /app/publish .
USER $APP_UID
ENTRYPOINT ["dotnet", "PqcVault.Api.dll"]
