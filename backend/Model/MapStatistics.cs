public class MapStatistics
{
    public int UniqueUsers { get; set; }
    public int TotalEntities { get; set; }
    public int TotalUsersForLatestRevisions { get; set; }
    public int TotalRevisions { get; set; }
    public int DeletedEntities { get; set; }
    public string? MostPopularDay { get; set; }
    public Dictionary<string, DailyStats>? RevisionsPerDay { get; set; }
}

public class DailyStats
{
    public int UniqueUsers { get; set; }
    public List<RevisionType>? Revisions { get; set; }
}

public class RevisionType
{
    public string? Type { get; set; }
    public int Count { get; set; }
}