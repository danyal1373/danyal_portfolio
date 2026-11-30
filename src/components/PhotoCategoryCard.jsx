import React, { useEffect, useState } from 'react';
import { Card, Box, Typography } from '@mui/material';
import { useNavigate } from 'react-router-dom';
import { useGlassmorphism } from '../hooks/useGlassmorphism';

export default function PhotoCategoryCard({ title, image, category }) {
  const [hover, setHover] = useState(false);
  const [imageReady, setImageReady] = useState(false);
  const navigate = useNavigate();
  const glassmorphism = useGlassmorphism();
  const safeImageSrc = encodeURI(image);

  useEffect(() => {
    let isCancelled = false;
    const img = new window.Image();
    img.onload = () => {
      if (!isCancelled) setImageReady(true);
    };
    img.onerror = () => {
      if (!isCancelled) setImageReady(false);
    };
    img.src = safeImageSrc;
    return () => {
      isCancelled = true;
    };
  }, [safeImageSrc]);
  const noisyBackgroundStyle = {
    position: 'relative',
    overflow: 'hidden',
    '&::before': {
      content: '""',
      position: 'absolute',
      inset: 0,
      backgroundImage: `url('data:image/svg+xml,%3Csvg viewBox=\\"0 0 512 512\\" xmlns=\\"http://www.w3.org/2000/svg\\"%3E%3Cfilter id=\\"noiseFilter\\"%3E%3CfeTurbulence type=\\"fractalNoise\\" baseFrequency=\\"0.8\\" numOctaves=\\"3\\" stitchTiles=\\"stitch\\"/%3E%3C/filter%3E%3Crect width=\\"100%\\" height=\\"100%\\" filter=\\"url(%23noiseFilter)\\"/%3E%3C/svg%3E')`,
      opacity: 0.08,
      pointerEvents: 'none',
      zIndex: 0,
    },
  };
  return (
    <Box
      sx={{
        width: '100%',
        aspectRatio: '1 / 2.4',
        position: 'relative',
        borderRadius: (theme) => theme.shape.borderRadius,
        overflow: 'hidden',
        boxShadow: 1,
        cursor: 'pointer',
        transition: 'box-shadow 0.3s',
        '&:hover': { boxShadow: 4 },
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'flex-end',
      }}
      onMouseEnter={() => setHover(true)}
      onMouseLeave={() => setHover(false)}
      onClick={() => navigate(`/photos/${category}`)}
    >
      {/* Background image */}
      <Box
        sx={{
          position: 'absolute',
          inset: 0,
          width: '100%',
          height: '100%',
          backgroundImage: `url("${safeImageSrc}")`,
          backgroundSize: 'cover',
          backgroundPosition: 'center',
          zIndex: 0,
          transition: 'opacity 0.35s ease',
          opacity: hover && imageReady ? 1 : 0,
        }}
      />
      <Box
        sx={{
          position: 'absolute',
          inset: 0,
          zIndex: 0,
          opacity: imageReady ? 0 : 1,
          transition: 'opacity 0.35s ease',
          background: 'linear-gradient(115deg, rgba(255,255,255,0.05) 8%, rgba(255,255,255,0.18) 18%, rgba(255,255,255,0.05) 33%)',
          backgroundSize: '200% 100%',
          animation: 'photoShimmer 1.4s ease-in-out infinite',
          '@keyframes photoShimmer': {
            '0%': { backgroundPosition: '200% 0' },
            '100%': { backgroundPosition: '-200% 0' },
          },
        }}
      />
      {/* Foreground card */}
      <Card
        sx={{
          ...glassmorphism.base,
          ...glassmorphism.withHighlights,
          ...glassmorphism.hover,
          ...noisyBackgroundStyle,
          width: '100%',
          height: '100%',
          display: 'flex',
          alignItems: 'flex-end',
          boxShadow: 'none',
          borderRadius: (theme) => theme.shape.borderRadius,
          position: 'relative',
          zIndex: 1,
          transition: 'opacity 0.4s',
          opacity: hover && imageReady ? 0 : 1,
        }}
      >
        <Typography variant="subtitle2" sx={{ color: 'text.secondary', p: 2 }}>
          {title}
        </Typography>
      </Card>
    </Box>
  );
} 
