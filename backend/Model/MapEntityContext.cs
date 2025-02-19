using Microsoft.EntityFrameworkCore;

public class MapEntityContext : DbContext
{
    public MapEntityContext(DbContextOptions<MapEntityContext> options) : base(options) { }

    public DbSet<MapEntity> MapEntities => Set<MapEntity>();

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        // MapEntity.Id and MapEntity.Revision together form the primary key
        modelBuilder.Entity<MapEntity>().HasKey(e => new { e.Id, e.Revision });
    }
}