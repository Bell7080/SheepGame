using System;
using UnityEngine;

/// <summary>campfire.json을 읽는 틀. 웹 시안과 같은 파일이다. 좌표는 1280x720, 왼쪽 위가 0.</summary>
[Serializable]
public class CampfireLayout
{
    [Serializable] public class Sway { public float speed, bend, fps; }
    [Serializable] public class Glow { public float x, y, rx, ry, poolPower, haloY, halo, haloPower, flicker, grain; public float[] pool, haloColor; }
    /// <summary>x, y는 그림 발치 가운데. bend가 0이면 움직이지 않는 그림(장작, 돌)</summary>
    [Serializable] public class Part { public string art; public float x, y, w, bend, speed, phase, stretch; }
    /// <summary>위로 떠오르는 것(불씨, 연기)</summary>
    [Serializable] public class Rise { public string art; public float x, y, w, up, drift, life, phase, alpha; }

    public float[] box; public Sway sway; public Glow glow; public Part[] parts; public Rise[] rise;

    public static CampfireLayout Read(TextAsset json) => JsonUtility.FromJson<CampfireLayout>(json.text);

    /// <summary>글로우의 밝기와 크기에 같이 곱하는 은은한 흔들림. 1 안팎</summary>
    public float Flicker(float t) => 1 + glow.flicker * (.5f * Mathf.Sin(t * 1.7f) + .3f * Mathf.Sin(t * 4.3f + 1.3f) + .2f * Mathf.Sin(t * 7.9f + .4f));
}
