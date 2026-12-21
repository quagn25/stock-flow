FROM mcr.microsoft.com/dotnet/sdk:10.0 AS build
WORKDIR /src

COPY Directory.Build.props Directory.Packages.props ./
COPY backend/StockFlow.slnx backend/
COPY backend/src/StockFlow.Domain/StockFlow.Domain.csproj backend/src/StockFlow.Domain/
COPY backend/src/StockFlow.Application/StockFlow.Application.csproj backend/src/StockFlow.Application/
COPY backend/src/StockFlow.Infrastructure/StockFlow.Infrastructure.csproj backend/src/StockFlow.Infrastructure/
COPY backend/src/StockFlow.API/StockFlow.API.csproj backend/src/StockFlow.API/
RUN dotnet restore backend/src/StockFlow.API/StockFlow.API.csproj

COPY backend/src/ backend/src/
RUN dotnet publish backend/src/StockFlow.API/StockFlow.API.csproj -c Release -o /app/publish --no-restore

FROM mcr.microsoft.com/dotnet/aspnet:10.0 AS final
WORKDIR /app
EXPOSE 8080

ENV ASPNETCORE_URLS=http://+:8080
ENV ASPNETCORE_ENVIRONMENT=Production

RUN adduser --disabled-password --gecos "" appuser && chown -R appuser /app
USER appuser

COPY --from=build /app/publish .
ENTRYPOINT ["dotnet", "StockFlow.API.dll"]
