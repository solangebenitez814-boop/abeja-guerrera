using System;
using System.IO;
using System.Text.Json;
using AbejaGuerrera.Core;

// Corre: dotnet run --project tests/CoreTests
// 1) chequeos básicos del core loop, 2) simulación de un jugador automático para ver el ritmo.
static class Program
{
    static int failures;

    static void Check(bool ok, string what)
    {
        Console.WriteLine((ok ? "  OK    " : "  FALLA ") + what);
        if (!ok) failures++;
    }

    static int Main()
    {
        string path = Path.Combine(AppContext.BaseDirectory, "../../../../../Assets/Resources/Balance/balance.json");
        var data = JsonSerializer.Deserialize<BalanceData>(File.ReadAllText(path), new JsonSerializerOptions { IncludeFields = true });

        Console.WriteLine("Chequeos:");
        Check(data.rarities.Length == 12 && data.hiveLevels.Length == 30 && data.slots.Length == 10, "la planilla se cargó completa");
        foreach (var h in data.hiveLevels)
        {
            double sum = 0; foreach (var c in h.rarityChances) sum += c;
            if (Math.Abs(sum - 1) > 1e-6) Check(false, $"probabilidades de colmena {h.level} suman {sum}");
        }
        Check(Math.Abs(Item.ComputeValue(data, 0, 0, 5) - 7.57486176) < 1e-6, "Arma Normal colmena 1 = 7,57 (igual que la planilla)");
        Check(data.GetWave(10).isBoss && !data.GetWave(11).isBoss, "jefe en la etapa 10");
        Check(Math.Abs(data.GetWave(1001).monsterHp / data.GetWave(901).monsterHp - 8) < 1e-9, "después de la etapa 1000 Infinito sigue creciendo ×8");

        var g = new Game(data, null, seed: 1);
        Check(!g.CanTapHive, "sin taps no se puede tocar la colmena");
        g.Save.hiveTaps = 3;
        Item it = g.TapHive();
        Check(it != null && g.PendingItem == it && !g.CanTapHive, "un tap da un ítem y hay que decidir antes del siguiente");
        double goldBefore = g.Save.gold;
        g.DiscardPending();
        Check(g.Save.gold > goldBefore && g.PendingItem == null, "descartar da oro");
        double atkBefore = g.BeeStats.atk + g.BeeStats.hp + g.BeeStats.def;
        g.TapHive(); g.EquipPending();
        Check(g.BeeStats.atk + g.BeeStats.hp + g.BeeStats.def > atkBefore, "equipar sube los stats");
        g.Save.gold = 1e9;
        Check(g.UpgradeHive() && g.Save.hiveLevel == 2, "el oro mejora la colmena");
        g.Save.hiveLevel = 30;
        Check(!g.UpgradeHive(), "la colmena no pasa de 30");
        Check(!g.ChooseClass(1), "no se elige clase antes de la etapa 20");
        g.Save.highestStage = 20;
        Check(g.NeedsClassChoice && g.ChooseClass(1) && g.CurrentClass.name == "Mago", "en la etapa 20 se elige clase");
        Check(!g.ChooseClass(2), "la clase se elige una sola vez");

        for (int c = 1; c < data.classes.Length; c++) Simulate(data, c);

        Console.WriteLine(failures == 0 ? "\nTodo OK" : $"\n{failures} chequeos fallaron");
        return failures == 0 ? 0 : 1;
    }

    // Jugador automático: toca la colmena, equipa si es mejor, mejora la colmena apenas puede.
    static void Simulate(BalanceData data, int choose)
    {
        Console.WriteLine($"\nSimulación ({data.classes[choose].name}): tiempo jugado → etapa, colmena, DPS");
        var g = new Game(data, null, seed: 42);
        double dt = 0.05, t = 0;
        double[] checkpoints = { 60, 300, 900, 1800, 3600, 7200, 14400, 28800 };
        int next = 0;
        while (next < checkpoints.Length)
        {
            g.Tick(dt); t += dt;
            if (g.NeedsClassChoice) g.ChooseClass(choose);
            while (g.CanTapHive)
            {
                g.TapHive();
                if (g.PendingIsUpgrade) g.EquipPending(); else g.DiscardPending();
            }
            while (g.UpgradeHive()) { }
            if (t >= checkpoints[next])
            {
                Console.WriteLine($"  {checkpoints[next] / 60,4:0} min → etapa {g.Save.stage,4} ({g.CurrentWave.mapName} {g.CurrentWave.levelInMap}), " +
                                  $"colmena {g.Save.hiveLevel,2}, DPS {Game.Format(g.BeeStats.Dps)}, HP {Game.Format(g.BeeStats.hp)}");
                next++;
            }
        }
    }
}
