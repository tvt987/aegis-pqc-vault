using PqcVault.Core.Catalog;
using PqcVault.Core.Engines;
using PqcVault.Core.Models;

var builder = WebApplication.CreateBuilder(args);

builder.Services.AddCors(options =>
{
    options.AddDefaultPolicy(policy =>
        policy.AllowAnyOrigin().AllowAnyHeader().AllowAnyMethod());
});

var app = builder.Build();
app.UseCors();

app.MapGet("/health", () => Results.Ok(new
{
    status = "healthy",
    version = "3.0.0",
    service = "aegis-pqc-vault-api",
    standards = new[]
    {
        "NIST FIPS 203 (ML-KEM)",
        "NIST FIPS 204 (ML-DSA)",
        "NSA CNSA 2.0 (2025-2033)",
        "RFC 9000 / RFC 9002 QUIC Anti-Amplification",
        "RFC 8446 / IETF X25519MLKEM768"
    },
    timestampUtc = DateTimeOffset.UtcNow
}));

app.MapGet("/api/v1/pqc/catalog", () => Results.Ok(new
{
    primitives = NistFipsCatalog.Primitives.Values,
    tlsSuites = NistFipsCatalog.TlsSuites.Values
}));

app.MapPost("/api/v1/pqc/handshake", (HandshakeAnalysisRequest request) =>
{
    try
    {
        var result = HandshakeAnalyzer.Analyze(request);
        return Results.Ok(result);
    }
    catch (ArgumentException ex)
    {
        return Results.BadRequest(new { error = ex.Message });
    }
});

app.MapPost("/api/v1/pqc/mosca-risk", (MoscaRiskRequest request) =>
{
    var result = MoscaRiskEngine.Evaluate(request);
    return Results.Ok(result);
});

app.MapPost("/api/v1/pqc/cbom-audit", (CbomAuditRequest request) =>
{
    var result = CbomAuditEngine.Audit(request);
    return Results.Ok(result);
});

app.MapPost("/api/v1/pqc/envelope-seal", (EnvelopeSealRequest request) =>
{
    try
    {
        var result = EnvelopeCryptoEngine.Seal(request);
        return Results.Ok(result);
    }
    catch (ArgumentException ex)
    {
        return Results.BadRequest(new { error = ex.Message });
    }
    catch (FormatException ex)
    {
        return Results.BadRequest(new { error = $"Invalid hexadecimal secret: {ex.Message}" });
    }
});

app.MapPost("/api/v1/pqc/envelope-verify", (EnvelopeVerifyRequest request) =>
{
    var result = EnvelopeCryptoEngine.VerifyAndUnseal(request);
    return Results.Ok(result);
});

app.MapPost("/api/v1/pqc/cnsa-compliance", (CnsaComplianceRequest request) =>
{
    var result = CnsaComplianceEngine.Evaluate(request);
    return Results.Ok(result);
});

app.MapPost("/api/v1/pqc/kms-rotation", (KmsRotationRequest request) =>
{
    try
    {
        var result = KmsRotationEngine.Simulate(request);
        return Results.Ok(result);
    }
    catch (ArgumentException ex)
    {
        return Results.BadRequest(new { error = ex.Message });
    }
});

app.MapPost("/api/v1/pqc/transport-bench", (TransportBenchRequest request) =>
{
    var result = QuicHandshakeEngine.Benchmark(request);
    return Results.Ok(result);
});

app.MapPost("/api/v1/pqc/ntt-multiply", (NttMultiplyRequest request) =>
{
    try
    {
        var result = NttLatticeEngine.MultiplyAndVerify(request);
        return Results.Ok(result);
    }
    catch (ArgumentException ex)
    {
        return Results.BadRequest(new { error = ex.Message });
    }
});

app.MapGet("/api/v1/pqc/security-profiles", () => Results.Ok(new
{
    profiles = LatticeSecurityEngine.Profiles.Values
}));

app.MapPost("/api/v1/pqc/kms-audit-ledger", (KmsRotationRequest request) =>
{
    try
    {
        var result = KmsRotationEngine.BuildAuditLedger(request);
        return Results.Ok(result);
    }
    catch (ArgumentException ex)
    {
        return Results.BadRequest(new { error = ex.Message });
    }
});

app.Run();

public partial class Program;
