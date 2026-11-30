import React, { useState, useEffect, useMemo, useRef } from 'react';
import { Box, Typography, Card, useTheme, useMediaQuery, IconButton, Dialog } from '@mui/material';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import CloseIcon from '@mui/icons-material/Close';
import NavigateBeforeIcon from '@mui/icons-material/NavigateBefore';
import NavigateNextIcon from '@mui/icons-material/NavigateNext';
import { useNavigate, useParams } from 'react-router-dom';
import { useGlassmorphism } from '../hooks/useGlassmorphism';
import AnimatedCircle from './AnimatedCircle';
import SEO from './SEO';

const FEATURED_LAYOUTS = {
  astrophotography: {
    'milky-way-pano': 'full',
    'bam-startrail': 'wide',
    'greek-ship': 'wide',
  },
};

const COLUMN_SPAN_BY_LAYOUT = {
  normal: { xs: 1, sm: 1, md: 1 },
  wide: { xs: 1, sm: 2, md: 2 },
  full: { xs: 1, sm: 2, md: 3 },
};

function computeMasonryLayout(images, imageRatios, columnCount, containerWidth, gap, featuredLayouts) {
  if (!images?.length || !columnCount || !containerWidth) {
    return { items: [], containerHeight: 0 };
  }

  const columnWidth = (containerWidth - gap * (columnCount - 1)) / columnCount;
  const columnHeights = new Array(columnCount).fill(0);
  const positioned = [];

  const getSpanForImage = (imageId) => {
    const layoutType = featuredLayouts[imageId] || 'normal';
    const requested = COLUMN_SPAN_BY_LAYOUT[layoutType]?.md || 1;
    return Math.min(Math.max(requested, 1), columnCount);
  };

  images.forEach((image) => {
    const span = getSpanForImage(image.id);
    const ratio = imageRatios[image.id] || 0.75;
    const itemWidth = columnWidth * span + gap * (span - 1);
    const itemHeight = itemWidth * ratio;

    let bestStartCol = 0;
    let bestTop = Number.POSITIVE_INFINITY;

    for (let startCol = 0; startCol <= columnCount - span; startCol += 1) {
      const segment = columnHeights.slice(startCol, startCol + span);
      const segmentTop = Math.max(...segment);
      if (segmentTop < bestTop) {
        bestTop = segmentTop;
        bestStartCol = startCol;
      }
    }

    const left = bestStartCol * (columnWidth + gap);
    const top = bestTop;
    const nextHeight = top + itemHeight + gap;

    for (let c = bestStartCol; c < bestStartCol + span; c += 1) {
      columnHeights[c] = nextHeight;
    }

    positioned.push({
      image,
      left,
      top,
      width: itemWidth,
      height: itemHeight,
    });
  });

  const containerHeight = Math.max(...columnHeights, 0) - gap;
  return {
    items: positioned,
    containerHeight: Math.max(containerHeight, 0),
  };
}

export default function PhotoCategoryPage() {
  const theme = useTheme();
  const isDesktop = useMediaQuery(theme.breakpoints.up('md'));
  const isTablet = useMediaQuery(theme.breakpoints.up('sm'));
  const navigate = useNavigate();
  const { category } = useParams();
  const [photoData, setPhotoData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [selectedIndex, setSelectedIndex] = useState(null);
  const [imageRatios, setImageRatios] = useState({});
  const [containerWidth, setContainerWidth] = useState(0);
  const gridRef = useRef(null);
  const images = useMemo(() => photoData?.images || [], [photoData]);
  const columnCount = isDesktop ? 3 : isTablet ? 2 : 1;
  const featuredLayouts = useMemo(() => FEATURED_LAYOUTS[category] || {}, [category]);
  const masonryLayout = useMemo(
    () => computeMasonryLayout(images, imageRatios, columnCount, containerWidth, 24, featuredLayouts),
    [images, imageRatios, columnCount, containerWidth, featuredLayouts]
  );

  useEffect(() => {
    const loadPhotoData = async () => {
      try {
        const response = await fetch(`/content/photos/${category}.json`);
        if (response.ok) {
          const data = await response.json();
          setPhotoData(data);
        } else {
          console.error('Failed to load photo data');
        }
      } catch (error) {
        console.error('Error loading photo data:', error);
      } finally {
        setLoading(false);
      }
    };

    loadPhotoData();
  }, [category]);

  useEffect(() => {
    if (!photoData?.images?.length) return;

    let isCancelled = false;

    const loadRatios = async () => {
      const ratioEntries = await Promise.all(
        photoData.images.map(
          (image) =>
            new Promise((resolve) => {
              const imgEl = new window.Image();
              imgEl.onload = () => {
                const ratio = imgEl.naturalWidth > 0 ? imgEl.naturalHeight / imgEl.naturalWidth : 0.75;
                resolve([image.id, ratio]);
              };
              imgEl.onerror = () => resolve([image.id, 0.75]);
              imgEl.src = image.src;
            })
        )
      );

      if (!isCancelled) {
        setImageRatios(Object.fromEntries(ratioEntries));
      }
    };

    loadRatios();

    return () => {
      isCancelled = true;
    };
  }, [photoData]);

  useEffect(() => {
    if (loading || !photoData || !gridRef.current) return undefined;

    const node = gridRef.current;
    const updateWidth = () => setContainerWidth(node.clientWidth);

    updateWidth();

    const resizeObserver = new ResizeObserver(updateWidth);
    resizeObserver.observe(node);
    window.addEventListener('resize', updateWidth);

    return () => {
      resizeObserver.disconnect();
      window.removeEventListener('resize', updateWidth);
    };
  }, [loading, photoData]);

  if (loading) {
    return (
      <Box sx={{ 
        background: theme.palette.background.default, 
        minHeight: '100vh', 
        py: 4,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center'
      }}>
        <Typography variant="h6" sx={{ color: theme.palette.text.secondary }}>
          Loading...
        </Typography>
      </Box>
    );
  }

  if (!photoData) {
    return (
      <Box sx={{ 
        background: theme.palette.background.default, 
        minHeight: '100vh', 
        py: 4,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center'
      }}>
        <Typography variant="h6" sx={{ color: theme.palette.text.secondary }}>
          Category not found
        </Typography>
      </Box>
    );
  }

  const currentImage = selectedIndex !== null ? images[selectedIndex] : null;
  const openLightbox = (index) => setSelectedIndex(index);
  const closeLightbox = () => setSelectedIndex(null);
  const showPrevious = () => {
    if (!images.length) return;
    setSelectedIndex((prev) => (prev - 1 + images.length) % images.length);
  };
  const showNext = () => {
    if (!images.length) return;
    setSelectedIndex((prev) => (prev + 1) % images.length);
  };

  return (
    <>
      <SEO 
        title={`${photoData?.title || 'Photography'} - Danyal Ghanbari`}
        description={photoData?.description || "Explore my photography portfolio featuring stunning images and professional photography work."}
        keywords={`photography, ${photoData?.title?.toLowerCase() || 'portfolio'}, Danyal Ghanbari, professional photography`}
        url={`/photos/${category}`}
      />
      <Box sx={{ background: theme.palette.background.default, minHeight: '100vh', py: 4 }}>
        {/* --- FIXED BACKGROUND --- */}
      <Box sx={{
        position: 'fixed',
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        overflow: 'hidden',
        zIndex: 0,
      }}>
        <AnimatedCircle color="#D11B28" size={800} frequency={0.22} phase={0} style={{ top: '50%', left: '55%' }} />
        <AnimatedCircle color="#ECB145" size={800} frequency={0.25} phase={1.2} style={{ top: '50%', left: '60%' }} />
        <AnimatedCircle color="#21A6C0" size={800} frequency={0.21} phase={2.1} style={{ top: '50%', left: '50%' }} />
      </Box>

      <Box sx={{ maxWidth: 1100, mx: 'auto', position: 'relative', zIndex: 1 }}>
        {/* Header with back button */}
        <Box sx={{ display: 'flex', alignItems: 'center', mb: 4 }}>
          <IconButton
            onClick={() => navigate('/photos')}
            sx={{ 
              mr: 2,
              color: theme.palette.text.secondary,
              '&:hover': {
                color: theme.palette.primary.main,
              }
            }}
          >
            <ArrowBackIcon />
          </IconButton>
          <Typography 
            variant="h1"
            sx={{ 
              color: theme.palette.text.primary, 
              fontWeight: theme.typography.h1.fontWeight,
              fontSize: { xs: '2.5rem', md: '5rem' },
              textAlign: 'right',
              flex: 1
            }}
          >
            {photoData.title}
          </Typography>
        </Box>

        {/* Description */}
        <Typography variant="body1" sx={{ color: theme.palette.text.secondary, mb: 6 }}>
          {photoData.description}
        </Typography>

        {/* Photo Grid */}
        <Box
          ref={gridRef}
          sx={{
            position: 'relative',
            minHeight: masonryLayout.containerHeight || 200,
          }}
        >
          {masonryLayout.items.map((item) => (
            <Box
              key={item.image.id}
              sx={{
                position: 'absolute',
                left: item.left,
                top: item.top,
                width: item.width,
                height: item.height,
              }}
            >
              <PhotoCard
                image={item.image}
                onClick={() => openLightbox(photoData.images.findIndex((img) => img.id === item.image.id))}
              />
            </Box>
          ))}
        </Box>
      </Box>

      <Dialog
        open={selectedIndex !== null}
        onClose={closeLightbox}
        fullScreen
        PaperProps={{
          sx: {
            background: 'rgba(0, 0, 0, 0.95)',
            backdropFilter: 'blur(6px)',
          },
        }}
      >
        <Box
          sx={{
            position: 'relative',
            width: '100%',
            height: '100%',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            p: { xs: 2, sm: 4 },
          }}
        >
          <IconButton
            onClick={closeLightbox}
            sx={{
              position: 'absolute',
              top: 12,
              right: 12,
              color: 'rgba(255,255,255,0.85)',
              backgroundColor: 'rgba(255,255,255,0.08)',
              '&:hover': { backgroundColor: 'rgba(255,255,255,0.16)' },
              zIndex: 3,
            }}
            aria-label="Close image viewer"
          >
            <CloseIcon />
          </IconButton>

          <IconButton
            onClick={showPrevious}
            sx={{
              position: 'absolute',
              left: { xs: 8, sm: 20 },
              color: 'rgba(255,255,255,0.75)',
              backgroundColor: 'rgba(255,255,255,0.06)',
              '&:hover': { backgroundColor: 'rgba(255,255,255,0.12)' },
              zIndex: 3,
            }}
            aria-label="Previous image"
          >
            <NavigateBeforeIcon />
          </IconButton>

          <IconButton
            onClick={showNext}
            sx={{
              position: 'absolute',
              right: { xs: 8, sm: 20 },
              color: 'rgba(255,255,255,0.75)',
              backgroundColor: 'rgba(255,255,255,0.06)',
              '&:hover': { backgroundColor: 'rgba(255,255,255,0.12)' },
              zIndex: 3,
            }}
            aria-label="Next image"
          >
            <NavigateNextIcon />
          </IconButton>

          {currentImage && (
            <Box sx={{ maxWidth: '100%', maxHeight: '100%', textAlign: 'center' }}>
              <Box
                component="img"
                src={encodeURI(currentImage.src)}
                alt={currentImage.alt}
                sx={{
                  maxWidth: '100%',
                  maxHeight: 'calc(100vh - 140px)',
                  width: 'auto',
                  height: 'auto',
                  objectFit: 'contain',
                  borderRadius: 1,
                }}
              />
              <Box sx={{ mt: 2 }}>
                <Typography sx={{ color: 'rgba(255,255,255,0.95)', fontWeight: 600 }}>
                  {currentImage.title}
                </Typography>
                <Typography variant="body2" sx={{ color: 'rgba(255,255,255,0.75)' }}>
                  {selectedIndex + 1} / {images.length}
                </Typography>
              </Box>
            </Box>
          )}
        </Box>
      </Dialog>
    </Box>
    </>
  );
}

function PhotoCard({ image, onClick }) {
  const theme = useTheme();
  const isDesktop = useMediaQuery(theme.breakpoints.up('md'));
  const glassmorphism = useGlassmorphism();
  const [hover, setHover] = useState(false);
  const [imageReady, setImageReady] = useState(false);
  const safeImageSrc = encodeURI(image.src);

  useEffect(() => {
    setImageReady(false);
  }, [safeImageSrc]);

  const noisyBackgroundStyle = {
    position: 'relative',
    overflow: 'hidden',
    '&::before': {
      content: '""',
      position: 'absolute',
      inset: 0,
      backgroundImage: `url('data:image/svg+xml,%3Csvg viewBox=\\"0 0 512 512\\" xmlns=\\"http://www.w3.org/2000/svg\\"%3E%3Cfilter id=\\"noiseFilter\\"%3E%3CfeTurbulence type=\\"fractalNoise\\" baseFrequency=\\"0.8\\" numOctaves=\\"3\\" stitchTiles=\\"stitch\\"/%3E%3C/filter%3E%3Crect width=\\"100%\\" height=\\"100%\\" filter=\\"url(%23noiseFilter)\\"/%3E%3C/svg%3E')`,
      opacity: theme.palette.mode === 'dark' ? 0.05 : 0.1,
      pointerEvents: 'none',
      zIndex: 0,
    },
  };

  return (
    <Card
      sx={{
        ...glassmorphism.base,
        ...glassmorphism.withHighlights,
        ...glassmorphism.hover,
        ...noisyBackgroundStyle,
        borderRadius: theme.shape.borderRadius,
        boxShadow: 0,
        overflow: 'hidden',
        cursor: 'pointer',
        height: '100%',
        transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
        '&:hover': {
          ...glassmorphism.hover['&:hover'],
          transform: 'translateY(-4px)',
        },
      }}
      onMouseEnter={() => setHover(true)}
      onMouseLeave={() => setHover(false)}
      onClick={onClick}
    >
      {/* Image */}
      <Box
        sx={{
          width: '100%',
          position: 'relative',
          overflow: 'hidden',
        }}
      >
        <Box
          component="img"
          src={safeImageSrc}
          alt={image.alt}
          loading="lazy"
          decoding="async"
          onLoad={() => setImageReady(true)}
          onError={() => setImageReady(false)}
          sx={{
            width: '100%',
            height: '100%',
            display: 'block',
            objectFit: 'cover',
            opacity: imageReady ? 1 : 0,
            backgroundColor: theme.palette.action.hover,
            transition: 'opacity 0.35s ease, transform 0.3s ease',
            transform: isDesktop && hover ? 'scale(1.05)' : 'scale(1)',
          }}
        />
        <Box
          sx={{
            position: 'absolute',
            inset: 0,
            opacity: imageReady ? 0 : 1,
            transition: 'opacity 0.35s ease',
            background: `linear-gradient(110deg, ${theme.palette.action.hover} 8%, ${theme.palette.action.selected} 18%, ${theme.palette.action.hover} 33%)`,
            backgroundSize: '200% 100%',
            animation: 'galleryShimmer 1.4s ease-in-out infinite',
            '@keyframes galleryShimmer': {
              '0%': { backgroundPosition: '200% 0' },
              '100%': { backgroundPosition: '-200% 0' },
            },
          }}
        />
        
        {/* Hover overlay with info */}
        <Box
          sx={{
            display: { xs: 'none', md: 'block' },
            position: 'absolute',
            bottom: 0,
            left: 0,
            right: 0,
            background: 'linear-gradient(transparent, rgba(0,0,0,0.8))',
            color: 'white',
            p: 2,
            transform: hover ? 'translateY(0)' : 'translateY(100%)',
            transition: 'transform 0.3s ease',
          }}
        >
          <Typography variant="h6" sx={{ fontWeight: 600, mb: 1 }}>
            {image.title}
          </Typography>
          <Typography variant="body2" sx={{ mb: 1, opacity: 0.9 }}>
            {image.description}
          </Typography>
          <Typography variant="caption" sx={{ opacity: 0.7 }}>
            {image.location} • {image.date}
          </Typography>
        </Box>
      </Box>
    </Card>
  );
} 