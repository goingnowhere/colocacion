// using System.Threading.RateLimiting;
using Microsoft.AspNetCore.HttpOverrides;
using Microsoft.EntityFrameworkCore;

var builder = WebApplication.CreateBuilder(args);

builder.Services.AddControllers().AddJsonOptions(options =>
{
    options.JsonSerializerOptions.AllowTrailingCommas = true;
});

//Add support for ForwardedHeadersOptions
builder.Services.Configure<ForwardedHeadersOptions>(options =>
{
    options.ForwardedHeaders = ForwardedHeaders.XForwardedFor | ForwardedHeaders.XForwardedProto;
});

builder.Services.AddDbContext<MapEntityContext>(options =>
{
    var path = Environment.GetEnvironmentVariable("DATABASE_FILEPATH") ?? "database.db";
    options.UseSqlite("Data Source=" + path);
});

builder.Services.AddCors(options =>
{
    options.AddPolicy("CORSPolicy", policy =>
    {
        policy.AllowAnyHeader().AllowAnyMethod().AllowAnyOrigin();
    });
});

// builder.Services.AddRateLimiter(options =>
// {
//     options.RejectionStatusCode = 429;
//     options.GlobalLimiter = PartitionedRateLimiter.Create<HttpContext, string>(httpContext =>
//         RateLimitPartition.GetSlidingWindowLimiter(
//             partitionKey: httpContext.Request.Headers.Host.ToString(),
//             factory: partition => new SlidingWindowRateLimiterOptions
//             {
//                 AutoReplenishment = true,
//                 PermitLimit = 100,
//                 QueueLimit = 0,
//                 Window = TimeSpan.FromMinutes(60),
//                 SegmentsPerWindow = 3
//             }
//         ));
// });

var app = builder.Build();

app.UseForwardedHeaders();
// app.UseHttpsRedirection();
app.UseCors("CORSPolicy");
// app.UseRateLimiter();
app.MapControllers();

app.Run();
