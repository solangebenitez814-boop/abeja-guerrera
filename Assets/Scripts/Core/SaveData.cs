using System;

namespace AbejaGuerrera.Core
{
    /// <summary>Todo lo que hay que guardar para seguir la partida otro día.</summary>
    [Serializable]
    public class SaveData
    {
        public int version = 1;
        public int stage = 1;           // etapa global que se está peleando
        public int highestStage = 0;    // etapa más alta vencida
        public double gold = 0;
        public int hiveTaps = 0;        // taps de colmena disponibles
        public int hiveLevel = 1;
        public int classId = 0;         // 0 = Abeja base
        public Item[] equipped;         // un lugar por espacio; un ítem con value 0 = espacio vacío
        public bool hasPendingItem;     // true = salió un ítem de la colmena y espera "equipar o descartar"
        public Item pendingItem;
    }
}
