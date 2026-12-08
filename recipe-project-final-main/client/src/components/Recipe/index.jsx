import { useEffect, useState, useContext } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import Details from '../Details';
import axios from 'axios';
import { useParams } from 'react-router-dom';
import Product from '../Product';
import DataContext from '../context/DataContext';
import style from './style.module.css';


function Recipe() {

    const navigate = useNavigate();
    const { id } = useParams();
    const [recipe, setRecipe] = useState();
    const [modalVisible, setModalVisible] = useState(false);
    const [tagRecipes, setTagRecipes] = useState([]);
    const [isFavorite, setIsFavorite] = useState(false);
    const [favMsg, setFavMsg] = useState('');
    const { curentUser, setCurentUser } = useContext(DataContext);


    useEffect(() => {
        const getData = async () => {
            try {
                let response = await axios.get(`${import.meta.env.VITE_API_URL}/api/recipe/${id}`);
                setRecipe(response.data);
            } catch (error) {
                console.log(error);
            }
        };

        const getDataByName = async () => {
            try {
                let response = await axios.post(`${import.meta.env.VITE_API_URL}/api/recipe/by/name`, { name: id });
                setRecipe(response.data);
            } catch (error) {
                console.log(error);
            }
        };

        if (/^\d+$/.test(id)) {
            getData();
        } else {
            getDataByName();
        }
    }, [id]);

    useEffect(() => {
        const updateViews = async () => {
            if (recipe) {
                try {
                    await axios.put(`${import.meta.env.VITE_API_URL}/api/recipe/views/update`, { id: recipe._id });
                } catch (error) {
                    console.log(error);
                }
            }
        };
        recipe && updateViews();
    }, [recipe]);

    // בדיקה האם המתכון כבר במועדפים כשנטען המתכון
    useEffect(() => {
        if (curentUser && recipe) {
            const favList = curentUser.favorite || [];
            setIsFavorite(favList.some(f => f.recipe === recipe.name));
        }
    }, [curentUser, recipe]);

    async function handleLikes() {
        if (!curentUser?._id) {
            alert("אתה צריך להתחבר כדי להוסיף למועדפים");
            return;
        }
        try {
            if (isFavorite) {
                await axios.post(`${import.meta.env.VITE_API_URL}/api/user/delete/favorite`, {
                    userId: curentUser._id,
                    recipeName: recipe.name,
                });
                setIsFavorite(false);
                const updatedFavorite = (curentUser.favorite || []).filter(f => f.recipe !== recipe.name);
                setCurentUser({ ...curentUser, favorite: updatedFavorite });
                setFavMsg('הוסר ממועדפים');
            } else {
                await axios.post(`${import.meta.env.VITE_API_URL}/api/user/add/favoriteRecipe`, {
                    email: curentUser.email,
                    recipe: recipe.name,
                });
                setIsFavorite(true);
                const updatedFavorite = [...(curentUser.favorite || []), { recipe: recipe.name }];
                setCurentUser({ ...curentUser, favorite: updatedFavorite });
                setFavMsg('✅ נוסף למועדפים!');
            }
            setTimeout(() => setFavMsg(''), 2500);
        } catch (error) {
            const msg = error.response?.data || error.message || 'שגיאה';
            setFavMsg(`❌ ${msg}`);
            setTimeout(() => setFavMsg(''), 3000);
        }
    }

    // שיתוף: מעתיקים קישור קבוע לפי מזהה המתכון, גם אם הדף נפתח לפי שם המתכון
    async function handleShare() {
        const link = `${window.location.origin}/recipe/${recipe._id}`;
        let copied = false;
        try {
            await navigator.clipboard.writeText(link);
            copied = true;
        } catch {
            // דפדפן שחוסם את ממשק ההעתקה: מעתיקים דרך שדה טקסט זמני
            const area = document.createElement('textarea');
            area.value = link;
            document.body.appendChild(area);
            area.select();
            copied = document.execCommand('copy');
            area.remove();
        }
        setFavMsg(copied ? '🔗 הקישור הועתק' : '❌ לא הצלחנו להעתיק את הקישור');
        setTimeout(() => setFavMsg(''), 2500);
    }

    const handleTagClick = async (tag) => {
        console.log(tag, "tag from recipe");
        try {
            const response = await axios.post(`${import.meta.env.VITE_API_URL}/api/recipe/find/by`, {
                field: "tags",
                filter: tag,
            });
            setTagRecipes(response.data);
            setModalVisible(true);
        } catch (error) {
            console.log(error);
        }
    };

    const handleRecipeClick = (selectedRecipeId) => {
        setModalVisible(false);
        navigate(`/recipe/${selectedRecipeId}`);
    };

    const adminEdit = () => {
        navigate(`/edit-recipe/${recipe._id}`)
    }

    return (
        <div className={style.recipeContainer}>
            {favMsg && <div className={style.favToast}>{favMsg}</div>}
            <div className={style.navigationBar}>
                <Link to={'/'} className={style.backLink}> חזרה </Link>
                <div className={style.actionButtons}>
                    <button
                        className={`${style.likeButton} ${isFavorite ? style.likeButtonActive : ''}`}
                        onClick={handleLikes}
                    >
                        {isFavorite ? '❤️ הסר ממועדפים' : '🤍 הוסף למועדפים'}
                    </button>
                    <button
                        className={style.shareButton}
                        onClick={handleShare}
                        disabled={!recipe}
                    >
                        🔗 העתקת קישור
                    </button>
                    {(curentUser?.admin || curentUser?.editor) && <button
                        className={style.adminButton}
                        onClick={adminEdit}>
                        <span>✏️</span> לעריכה
                    </button>}
                </div>
            </div>
            <h1>{recipe && recipe.name}</h1>
            <div className={style.tagsContainer}>
                {recipe && recipe.tags.map((tag, index) => (
                    <span
                        className={style.tag}
                        key={index}
                        onClick={() => handleTagClick(tag)}
                    >
                        {tag}
                    </span>
                ))}
            </div>
            <img
                className={style.recipeImage}
                src={recipe && recipe.image}
                alt={recipe && recipe.name}
            />
            <div className={style.recipeDetails}>
                {recipe && <Details details={recipe} />}
            </div>
            <h5 className={style.sectionTitle}>מוצרים:</h5>
            <ul className={style.productList}>
                {recipe && recipe.product.map((productItem, index) => (
                    <li className={style.productItem} key={index}>
                        <div>
                            <span className={style.itemNumber}>{index + 1}.</span>
                            <span className={style.itemContent}>
                                <Product productItem={productItem} />
                            </span>
                        </div>
                    </li>
                ))}
            </ul>
            <h5 className={style.sectionTitle}>הוראות הכנה:</h5>
            <ul className={style.directionsList}>
                {recipe && recipe.directions.map((directionItem, index) => (
                    <li className={style.directionItem} key={index}>
                        <div>
                            <span className={style.itemNumber}>{index + 1}.</span>
                            <span className={style.itemContent}>
                                <Product productItem={directionItem} />
                            </span>
                        </div>
                    </li>
                ))}
            </ul>

            {modalVisible && (
                <div className={style.tagsModal}>
                    <div className={style.tagsModalContent}>
                        <button className={style.closeButton} onClick={() => setModalVisible(false)}>סגור</button>
                        <br /><br />
                        <div className={style.modalRecipes}>
                            {tagRecipes.map((tagRecipe) => (
                                <div
                                    key={tagRecipe._id}
                                    className={style.modalRecipeItem}
                                    onClick={() => handleRecipeClick(tagRecipe._id)}
                                >
                                    <span>
                                        <img
                                            className={style.modalRecipeImage}
                                            src={tagRecipe.image}
                                            alt={tagRecipe.name}
                                        />
                                        <p className={style.modalRecipeName}>{tagRecipe.name}</p>
                                    </span>
                                </div>
                            ))}
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}

export default Recipe;
