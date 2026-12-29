using System;
using UnityEngine;

/// <summary>layout.json을 읽는 틀. 웹 시안과 같은 파일이라 숫자는 그쪽에서 고쳐 복사한다.</summary>
[Serializable]
public class MeadowLayout
{
    [Serializable] public class Wind { public float speed, tuft, flower, frame, gust; }
    [Serializable] public class Ground { public float[] tile, light, dark, cloud; public float cloudSpeed; }
    [Serializable] public class Tone { public float[] center, mulCenter, mulEdge, addCenter, addEdge; public float inner, outer, grain; }
    [Serializable] public class Stitch { public float x, y; }
    [Serializable] public class Item { public string art; public float x, y, scale, phase; public bool flip; }

    [Serializable] public class Rect4 { public float x, y, w, h; }
    [Serializable] public class Shop { public Rect4 cloth; public float[] fold; public float flutter, frame; public Item[] sprites; }

    public Shop shop; public Wind wind; public Ground ground; public Tone tone; public Stitch stitch; public Item[] sprites;

    public static MeadowLayout Read(TextAsset json) => JsonUtility.FromJson<MeadowLayout>(json.text);
    public static Vector4 V(float[] a) => new Vector4(a[0], a[1], a.Length > 2 ? a[2] : 0, 1);
}
