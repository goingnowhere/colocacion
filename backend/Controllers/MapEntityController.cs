using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

[ApiController]
[Route("api/v1/mapentities")]
public class MapEntitiesController : ControllerBase
{
    private readonly MapEntityContext _context;
    public MapEntitiesController(MapEntityContext context) => _context = context;

    /// <summary>
    /// Get all map entitites but keep only the latest revision, also omit deleted entities
    /// </summary>
    [HttpGet]
    public async Task<ActionResult<IEnumerable<GetMapEntityRequest>>> GetLatestMapEntitiesAsync()
    {
        var latestMapEntities = await _context.MapEntities
            .GroupBy(x => x.Id)
            .Where(x => x.All(y => y.IsDeleted == false)) // Don't select entity if a revisions have been deleted
            .Select(x => x.OrderByDescending(y => y.Revision).First())
            .ToListAsync();

        return Ok(latestMapEntities.Select(MapEntityToGetMapEntityRequest));
    }

    /// <summary>
    /// An endpoint that only get the latest revisions of a MapEntity that is deleted
    /// </summary>
    [HttpGet("deleted")]
    public async Task<ActionResult<IEnumerable<GetMapEntityRequest>>> GetDeletedMapEntitiesAsync()
    {
        var deletedMapEntities = await _context.MapEntities
            .Where(x => x.IsDeleted == true)
            .GroupBy(x => x.Id)
            .Select(x => x.OrderByDescending(y => y.Revision).First())
            .ToListAsync();

        return Ok(deletedMapEntities.Select(MapEntityToGetMapEntityRequest));
    }

    [HttpGet("{id:int}/{revision:int}")]
    public async Task<ActionResult<GetMapEntityRequest>> GetMapEntity(int id, int revision)
    {
        var mapEntity = await _context.MapEntities.FindAsync(id, revision);

        if (mapEntity == null) return NotFound();

        return MapEntityToGetMapEntityRequest(mapEntity);
    }

    /// <summary>
    /// Get all revisions of a MapEntity
    /// </summary>
    [HttpGet("{id:int}")]
    public async Task<ActionResult<IEnumerable<GetMapEntityRequest>>> GetMapEntityRevisions(int id)
    {
        var mapEntities = await _context.MapEntities
            .Where(x => x.Id == id)
            .OrderBy(x => x.Revision)
            .ToListAsync();

        if (mapEntities == null) return NotFound();

        return Ok(mapEntities.Select(MapEntityToGetMapEntityRequest));
    }

    [HttpGet("raw")]
    public async Task<ActionResult<IEnumerable<MapEntity>>> GetRawMapEntitiesAsync(string? key)
    {
        if (key == "niugneg") return await _context.MapEntities.ToListAsync();
        else return NotFound();
    }

    /// <summary>
    /// A PUT endpoint to update a MapEntity from a PostMapEntityRequest.
    /// It will return a 404 if the MapEntity does not exist.
    /// It will increase revision by 1 and update the GeoJson field.
    /// </summary>
    [HttpPut("{id:int}")]
    public async Task<IActionResult> UpdateMapEntity(int id, PostMapEntityRequest postMapEntityRequest)
    {
        if (id != postMapEntityRequest.Id) return BadRequest("Id in URL does not match Id in body, whats up with that?");
        if (JsonValidator.IsValidJson(postMapEntityRequest.GeoJson) == false) return BadRequest("Get your JSON in order!");

        //Get the mapentity with the highest revision as long as it hasn't been deleted
        MapEntity? mapEntity = await GetLatestMapEntityRevision(id);

        if (mapEntity == null) return NotFound("The MapEntity you are trying to update does not exist. Weird!");

        MapEntity newMapEntityRevision = new(mapEntity, postMapEntityRequest, HttpContext?.Connection?.RemoteIpAddress!);

        _context.MapEntities.Add(newMapEntityRevision);
        await _context.SaveChangesAsync();

        //Return the new revision
        return CreatedAtAction(
            nameof(GetMapEntity),
            new { id = newMapEntityRevision.Id, revision = newMapEntityRevision.Revision },
            MapEntityToGetMapEntityRequest(newMapEntityRevision));
    }

    [HttpPost]
    public async Task<ActionResult<GetMapEntityRequest>> CreateMapEntity(PostMapEntityRequest postMapEntityRequest)
    {
        if (postMapEntityRequest.GeoJson == null) return BadRequest("GeoJson is required");
        if (JsonValidator.IsValidJson(postMapEntityRequest.GeoJson) == false) return BadRequest("GeoJson is not valid JSON");

        //Get the highest ID and increment it by 1. Can this be solved by the database instead?
        int highestId = await GetHighestIDInDatabase();

        var mapEntity = new MapEntity(highestId, postMapEntityRequest, HttpContext?.Connection?.RemoteIpAddress!);

        _context.MapEntities.Add(mapEntity);
        await _context.SaveChangesAsync();

        return CreatedAtAction(
            nameof(GetMapEntity),
            new { id = mapEntity.Id, revision = mapEntity.Revision },
            MapEntityToGetMapEntityRequest(mapEntity));
    }

    [HttpDelete("{id:int}")]
    public async Task<ActionResult> SetMapEntityToDeleted(int id, [FromQuery] string reason)
    {
        Console.WriteLine($"Reason: {reason}");
        var mapEntity = await GetLatestMapEntityRevision(id);
        if (mapEntity == null) return NotFound("Whoopsie, trying to delete a MapEntity that doesn't exist are we?");

        mapEntity.MarkDeleted(reason, HttpContext?.Connection?.RemoteIpAddress!);

        _context.Entry(mapEntity).State = EntityState.Modified;
        await _context.SaveChangesAsync();

        return NoContent();
    }

    [HttpGet("stats")]
    public async Task<ActionResult<MapStatistics>> GetStatistics()
    {
        var mapEntities = await _context.MapEntities.ToListAsync();
        if (mapEntities.Count == 0) return Ok(new MapStatistics());

        var revisionsPerDay = mapEntities
            .GroupBy(m => m.TimeStamp.Date)
            .Select(g => new
            {
                Day = g.Key,
                Stats = new DailyStats
                {
                    UniqueUsers = g.Select(m => m.IPAddress).Distinct().Count(),
                    Revisions = g.GroupBy(m => m.Revision == 1 ? "Added" : m.IsDeleted ? "Deleted" : "Modified")
                        .Select(gg => new RevisionType { Type = gg.Key, Count = gg.Count() }).ToList()
                }
            }).ToList();

        var mostPopularDay = revisionsPerDay.OrderByDescending(g => g.Stats?.Revisions?.Sum(r => r.Count)).First().Day;

        var v = new MapStatistics
        {
            MostPopularDay = mostPopularDay.ToString("yyyy-MM-dd"),
            UniqueUsers = mapEntities.Select(m => m.IPAddress).Distinct().Count(),
            TotalEntities = mapEntities.GroupBy(x => x.Id).Select(x => x.OrderByDescending(y => y.Revision).Where(x => !x.IsDeleted).First()).Count(),
            TotalUsersForLatestRevisions = mapEntities.GroupBy(x => x.Id).Select(x => x.OrderByDescending(y => y.Revision).First()).Select(m => m.IPAddress).Distinct().Count(),
            TotalRevisions = mapEntities.Count,
            DeletedEntities = mapEntities.Count(m => m.IsDeleted),
            RevisionsPerDay = revisionsPerDay.ToDictionary(g => g.Day.ToString("yyyy-MM-dd"), g => g.Stats),
        };

        return Ok(v);
    }

    private static GetMapEntityRequest MapEntityToGetMapEntityRequest(MapEntity mapEntity) =>
        new()
        {
            Id = mapEntity.Id,
            Revision = mapEntity.Revision,
            GeoJson = mapEntity.GeoJson,
            TimeStamp = mapEntity.TimeStamp,
            IsDeleted = mapEntity.IsDeleted,
            DeleteReason = mapEntity.DeleteReason
        };

    private async Task<MapEntity?> GetLatestMapEntityRevision(long id) =>
        await _context.MapEntities
        .Where(x => x.Id == id)
        .OrderByDescending(x => x.Revision)
        .FirstOrDefaultAsync();

    private async Task<int> GetHighestIDInDatabase() =>
        await _context.MapEntities
        .OrderByDescending(x => x.Id)
        .Select(x => x.Id)
        .FirstOrDefaultAsync() + 1;
}
