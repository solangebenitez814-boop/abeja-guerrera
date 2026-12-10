namespace AbejaGuerrera.Core
{
    /// <summary>Stats finales de la abeja (base + equipo, por la clase).</summary>
    public struct Stats
    {
        public double hp;
        public double atk;
        public double def;
        public double attackSpeed;   // ataques por segundo
        public double critChance;    // 0 a 1
        public double critDamage;    // 1.5 = +50 %

        /// <summary>Daño por segundo aproximado (misma fórmula que la hoja Clases).</summary>
        public double Dps => atk * attackSpeed * (1 + critChance * (critDamage - 1));
    }
}
