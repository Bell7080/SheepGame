using System;
using System.IO;
using System.Linq;
using UnityEditor;
using UnityEngine;

/// <summary>
/// UI 그림을 넣으면 스프라이트로 바꾸고 9조각 테두리를 채운다. 값은 Sprites 폴더 바로 위의 ui.json에서 읽는다.
/// 이미 들어 있는 그림에 다시 걸려면 Sprites 폴더에서 오른쪽 단추 > Reimport.
/// </summary>
public class UiSpriteImporter : AssetPostprocessor
{
    [Serializable] class Entry { public string name; public int w, h; public float[] border; public float scale; }
    [Serializable] class List { public Entry[] sprites; }

    void OnPreprocessTexture()
    {
        string dir = Path.GetDirectoryName(assetPath), json = Path.Combine(Path.GetDirectoryName(dir) ?? "", "ui.json");
        if (Path.GetFileName(dir) != "Sprites" || !File.Exists(json)) return;
        var e = JsonUtility.FromJson<List>(File.ReadAllText(json)).sprites.FirstOrDefault(s => s.name == Path.GetFileNameWithoutExtension(assetPath)); if (e == null) return;
        var t = (TextureImporter)assetImporter; t.textureType = TextureImporterType.Sprite; t.spriteImportMode = SpriteImportMode.Single; t.spritePixelsPerUnit = 100;
        t.spriteBorder = new Vector4(e.border[0], e.border[3], e.border[2], e.border[1]);   // ui.json은 왼, 위, 오른, 아래. 유니티는 왼, 아래, 오른, 위
        t.alphaIsTransparency = true; t.mipmapEnabled = true; t.wrapMode = TextureWrapMode.Clamp; t.textureCompression = TextureImporterCompression.CompressedHQ;
        var s = new TextureImporterSettings(); t.ReadTextureSettings(s); s.spriteMeshType = SpriteMeshType.FullRect; t.SetTextureSettings(s);
    }
}
